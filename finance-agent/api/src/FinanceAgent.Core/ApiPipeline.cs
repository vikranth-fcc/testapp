using System.Diagnostics;
using System.Text.RegularExpressions;
using FinanceAgent.Core.Security;
using Microsoft.Extensions.Logging;

namespace FinanceAgent.Core;

public enum FinanceOperation
{
    GetOverdueVendorInvoices,
    SummarizeVendorBalances,
    SummarizeVendorAging,
}

public sealed record ApiResult(int Status, object Body, string CorrelationId);

/// <summary>Authenticate, validate, call D365, map errors and write the audit record.</summary>
public sealed partial class ApiPipeline(
    EntraTokenValidator validator, FinanceAgentOperations operations, ILogger<ApiPipeline> logger)
{
    /// <summary>Largest accepted request body, in characters.</summary>
    public const int MaxBodyLength = 16 * 1024;

    /// <param name="body">The request body, or null when it exceeded <see cref="MaxBodyLength"/>.</param>
    public async Task<ApiResult> RunAsync(
        FinanceOperation operation,
        string? authorizationHeader,
        string? correlationHeader,
        string? body,
        CancellationToken cancellationToken)
    {
        var correlationId = correlationHeader is not null && CorrelationPattern().IsMatch(correlationHeader)
            ? correlationHeader
            : Guid.NewGuid().ToString();

        var timer = Stopwatch.StartNew();
        string? user = null;
        string? company = null;

        try
        {
            var caller = await validator.ValidateAsync(authorizationHeader, cancellationToken);
            user = caller.ObjectId;

            if (body is null)
            {
                throw FinanceAgentException.InvalidParameter("The request body is too large.");
            }

            object response;
            int count;

            if (operation == FinanceOperation.GetOverdueVendorInvoices)
            {
                var request = RequestParser.ParseOverdueInvoices(body);
                company = request.DataAreaId;
                var result = await operations.GetOverdueVendorInvoicesAsync(request, caller.Token, correlationId, cancellationToken);
                (response, count) = (result, result.Items.Count);
            }
            else if (operation == FinanceOperation.SummarizeVendorBalances)
            {
                var request = RequestParser.ParseVendorBalances(body);
                company = request.DataAreaId;
                var result = await operations.SummarizeVendorBalancesAsync(request, caller.Token, correlationId, cancellationToken);
                (response, count) = (result, result.Items.Count);
            }
            else if (operation == FinanceOperation.SummarizeVendorAging)
            {
                var request = RequestParser.ParseVendorAging(body);
                company = request.DataAreaId;
                var result = await operations.SummarizeVendorAgingAsync(request, caller.Token, correlationId, cancellationToken);
                (response, count) = (result, result.Items.Count);
            }
            else
            {
                throw FinanceAgentException.InvalidParameter("Unknown operation.");
            }

            Audit(correlationId, user, operation, company, "OK", count, timer.ElapsedMilliseconds);
            return new ApiResult(200, response, correlationId);
        }
        catch (FinanceAgentException e)
        {
            Audit(correlationId, user, operation, company, e.Code, 0, timer.ElapsedMilliseconds);

            if (e.InnerException is not null)
            {
                // Type and status only: upstream messages can contain data.
                logger.LogWarning("FinanceAgentFailure {CorrelationId} {Code} {Cause} {UpstreamStatus}",
                    correlationId, e.Code, e.InnerException.GetType().Name,
                    (e.InnerException as HttpRequestException)?.StatusCode);
            }

            return Error(e, correlationId);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            Audit(correlationId, user, operation, company, "CANCELLED", 0, timer.ElapsedMilliseconds);
            throw;
        }
        catch (Exception e)
        {
            var mapped = FinanceAgentException.UpstreamUnavailable();
            Audit(correlationId, user, operation, company, "UNEXPECTED_ERROR", 0, timer.ElapsedMilliseconds);
            logger.LogError("FinanceAgentUnexpected {CorrelationId} {Cause} {Stack}",
                correlationId, e.GetType().Name, e.StackTrace);
            return Error(mapped, correlationId);
        }
    }

    private static ApiResult Error(FinanceAgentException e, string correlationId) =>
        new(e.Status, new ErrorResponse(correlationId, e.Code, e.Message, e.Retryable), correlationId);

    // Never add tokens, amounts, vendor data or request bodies to this record.
    private void Audit(
        string correlationId, string? user, FinanceOperation operation, string? company,
        string outcome, int resultCount, long durationMs) =>
        logger.LogInformation(
            "FinanceAgentAudit {CorrelationId} {UserObjectId} {Operation} {Company} {Outcome} {ResultCount} {DurationMs}",
            correlationId, user, operation, company, outcome, resultCount, durationMs);

    [GeneratedRegex(@"^[A-Za-z0-9-]{8,64}\z")]
    private static partial Regex CorrelationPattern();
}
