using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace FinanceAgent.Core;

public sealed class D365Options
{
    public required Uri BaseUrl { get; init; }
    public TimeSpan Timeout { get; init; } = TimeSpan.FromSeconds(30);
    public TimeSpan RetryDelay { get; init; } = TimeSpan.FromSeconds(1);
}

/// <summary>
/// Calls the FCC_FinanceAgentService custom service. The path is fixed; only validated values are
/// sent, in the JSON body. Both operations are read-only, so one retry is safe.
/// </summary>
public sealed class D365FinanceBackend(HttpClient http, D365Options options, IDownstreamTokenProvider tokens) : IFinanceBackend
{
    private const string ServicePath = "api/services/FCC_FinanceAgentServiceGroup/FCC_FinanceAgentService/";
    private const int MaxAttempts = 2;

    // A field D365 leaves out must fail the call instead of becoming zero or empty.
    private static readonly JsonSerializerOptions ResponseOptions =
        new(JsonSerializerDefaults.Web)
        {
            RespectRequiredConstructorParameters = true,
            AllowDuplicateProperties = false,
        };

    private sealed class ServiceResponse<T>
    {
        public string? ErrorCode { get; set; }
        public List<T>? Items { get; set; }
        public long? NextRecId { get; set; }
        public bool? IsComplete { get; set; }
        public decimal? TotalOutstandingAmount { get; set; }
        public int? TotalInvoiceLineCount { get; set; }
    }

    public async Task<BackendInvoicePage> GetOverdueInvoicesAsync(
        OverdueInvoicesRequest request, long afterRecId, string userToken, string correlationId, CancellationToken cancellationToken)
    {
        var body = new
        {
            _request = new
            {
                dataAreaId = request.DataAreaId,
                asOfDate = request.AsOfDate,
                minimumOutstandingAmount = request.MinimumOutstandingAmount,
                currencyCode = request.CurrencyCode,
                vendorAccount = request.VendorAccount ?? string.Empty,
                pageSize = request.PageSize,
                afterRecId,
            },
        };

        var response = await CallAsync<BackendInvoice>("getOverdueVendorInvoices", body, userToken, correlationId, cancellationToken);
        // Without a position, or when D365 contradicts itself, a partial result would look complete.
        return response.NextRecId is { } next && response.IsComplete == (next == 0)
            ? new BackendInvoicePage(response.Items!, next)
            : throw FinanceAgentException.D365ValidationFailed();
    }

    public async Task<IReadOnlyList<BackendBalance>> GetVendorBalancesAsync(
        VendorBalancesRequest request, string userToken, string correlationId, CancellationToken cancellationToken)
    {
        var body = new
        {
            _request = new
            {
                dataAreaId = request.DataAreaId,
                asOfDate = request.AsOfDate,
                currencyCode = request.CurrencyCode,
                vendorAccounts = request.VendorAccounts,
                top = request.Top,
            },
        };

        var response = await CallAsync<BackendBalance>("summarizeVendorBalances", body, userToken, correlationId, cancellationToken);
        return response.IsComplete == true ? response.Items! : throw FinanceAgentException.D365ValidationFailed();
    }

    public async Task<BackendAging> GetVendorAgingAsync(
        VendorAgingRequest request, string userToken, string correlationId, CancellationToken cancellationToken)
    {
        var body = new
        {
            _request = new
            {
                dataAreaId = request.DataAreaId,
                asOfDate = request.AsOfDate,
                currencyCode = request.CurrencyCode,
                bucketDays = request.BucketDays,
            },
        };

        var response = await CallAsync<BackendAgingBucket>("summarizeVendorAging", body, userToken, correlationId, cancellationToken);

        return response is { IsComplete: true, TotalOutstandingAmount: { } amount, TotalInvoiceLineCount: { } lines }
            ? new BackendAging(response.Items!, amount, lines)
            : throw FinanceAgentException.D365ValidationFailed();
    }

    private async Task<ServiceResponse<T>> CallAsync<T>(
        string operation, object body, string userToken, string correlationId, CancellationToken cancellationToken)
    {
        var token = await tokens.GetTokenAsync(userToken, cancellationToken);
        var uri = new Uri(options.BaseUrl.AbsoluteUri.TrimEnd('/') + "/" + ServicePath + operation);

        for (var attempt = 1; ; attempt++)
        {
            try
            {
                return await SendAsync<T>(uri, body, token, correlationId, cancellationToken);
            }
            catch (FinanceAgentException e) when (e.Retryable && attempt < MaxAttempts)
            {
                await Task.Delay(options.RetryDelay * attempt, cancellationToken);
            }
        }
    }

    private async Task<ServiceResponse<T>> SendAsync<T>(
        Uri uri, object body, string token, string correlationId, CancellationToken cancellationToken)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(options.Timeout);

        using var message = new HttpRequestMessage(HttpMethod.Post, uri) { Content = JsonContent.Create(body) };
        message.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        message.Headers.Add("x-ms-client-request-id", correlationId);
        // Content-Length instead of chunked encoding.
        await message.Content.LoadIntoBufferAsync();

        try
        {
            using var response = await http.SendAsync(message, timeout.Token);

            if (!response.IsSuccessStatusCode)
            {
                throw FromStatus(response.StatusCode);
            }

            var result = await response.Content.ReadFromJsonAsync<ServiceResponse<T>>(ResponseOptions, timeout.Token)
                ?? throw FinanceAgentException.D365ValidationFailed();

            if (!string.IsNullOrEmpty(result.ErrorCode))
            {
                throw FromServiceCode(result.ErrorCode);
            }

            // A missing error code or list, or an empty row, is never treated as "no results".
            return result.ErrorCode is null || result.Items is null || result.Items.Any(i => i is null)
                ? throw FinanceAgentException.D365ValidationFailed()
                : result;
        }
        catch (OperationCanceledException e) when (!cancellationToken.IsCancellationRequested)
        {
            throw FinanceAgentException.Timeout(e);
        }
        catch (HttpRequestException e)
        {
            throw FinanceAgentException.UpstreamUnavailable(e);
        }
        catch (JsonException e)
        {
            throw FinanceAgentException.D365ValidationFailed(e);
        }
    }

    private static FinanceAgentException FromStatus(HttpStatusCode status)
    {
        var upstream = new HttpRequestException(
            string.Create(CultureInfo.InvariantCulture, $"D365 returned HTTP {(int)status}."), null, status);

        return status switch
        {
            HttpStatusCode.Unauthorized => FinanceAgentException.AuthenticationRequired(upstream),
            HttpStatusCode.Forbidden => FinanceAgentException.AuthorizationDenied(upstream),
            HttpStatusCode.RequestTimeout or HttpStatusCode.GatewayTimeout => FinanceAgentException.Timeout(upstream),
            HttpStatusCode.TooManyRequests or HttpStatusCode.BadGateway or HttpStatusCode.ServiceUnavailable
                => FinanceAgentException.UpstreamUnavailable(upstream),
            _ => FinanceAgentException.D365ValidationFailed(upstream),
        };
    }

    private static FinanceAgentException FromServiceCode(string code) => code switch
    {
        "AUTHORIZATION_DENIED" => FinanceAgentException.AuthorizationDenied(),
        "INVALID_PARAMETER" => FinanceAgentException.InvalidParameter(),
        "COMPANY_CONTEXT_REQUIRED" => FinanceAgentException.CompanyContextRequired(),
        "RESULT_LIMIT_EXCEEDED" => FinanceAgentException.ResultLimitExceeded(),
        _ => FinanceAgentException.D365ValidationFailed(),
    };
}
