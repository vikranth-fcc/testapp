using System.Net;
using System.Text;
using System.Text.Json;
using FinanceAgent.Core;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;

namespace FinanceAgent.Functions;

/// <summary>
/// The only three HTTP operations, all read-only. The authorization level is anonymous because the Entra ID token
/// is validated by <see cref="ApiPipeline"/>; there is no function key to leak.
/// </summary>
public sealed class FinanceFunctions(ApiPipeline pipeline)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    [Function("getOverdueVendorInvoices")]
    public Task<HttpResponseData> GetOverdueVendorInvoices(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "finance/vendor-invoices/overdue")] HttpRequestData request,
        CancellationToken cancellationToken) =>
        HandleAsync(FinanceOperation.GetOverdueVendorInvoices, request, cancellationToken);

    [Function("summarizeVendorBalances")]
    public Task<HttpResponseData> SummarizeVendorBalances(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "finance/vendor-balances/summary")] HttpRequestData request,
        CancellationToken cancellationToken) =>
        HandleAsync(FinanceOperation.SummarizeVendorBalances, request, cancellationToken);

    [Function("summarizeVendorAging")]
    public Task<HttpResponseData> SummarizeVendorAging(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "finance/vendor-aging/summary")] HttpRequestData request,
        CancellationToken cancellationToken) =>
        HandleAsync(FinanceOperation.SummarizeVendorAging, request, cancellationToken);

    private async Task<HttpResponseData> HandleAsync(
        FinanceOperation operation, HttpRequestData request, CancellationToken cancellationToken)
    {
        var result = await pipeline.RunAsync(
            operation,
            Header(request, "Authorization"),
            Header(request, "x-correlation-id"),
            await ReadBodyAsync(request.Body, cancellationToken),
            cancellationToken);

        var response = request.CreateResponse((HttpStatusCode)result.Status);
        response.Headers.Add("Content-Type", "application/json; charset=utf-8");
        response.Headers.Add("Cache-Control", "no-store");
        response.Headers.Add("x-correlation-id", result.CorrelationId);
        await response.Body.WriteAsync(
            JsonSerializer.SerializeToUtf8Bytes(result.Body, result.Body.GetType(), Json), cancellationToken);
        return response;
    }

    private static string? Header(HttpRequestData request, string name) =>
        request.Headers.TryGetValues(name, out var values) ? values.FirstOrDefault() : null;

    /// <summary>Returns null when the body is larger than the limit.</summary>
    private static async Task<string?> ReadBodyAsync(Stream body, CancellationToken cancellationToken)
    {
        using var reader = new StreamReader(body, Encoding.UTF8);
        var buffer = new char[ApiPipeline.MaxBodyLength + 1];
        var length = await reader.ReadBlockAsync(buffer, cancellationToken);
        return length > ApiPipeline.MaxBodyLength ? null : new string(buffer, 0, length);
    }
}
