using System.Net;
using System.Security.Cryptography;
using System.Text;
using FinanceAgent.Core;
using FinanceAgent.Core.Security;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace FinanceAgent.Tests;

internal static class Tokens
{
    public static readonly AuthOptions Options = new()
    {
        TenantId = "11111111-1111-1111-1111-111111111111",
        ApiClientId = "22222222-2222-2222-2222-222222222222",
        RequiredScope = "Finance.Read",
    };

    public static readonly RsaSecurityKey Key = new(RSA.Create(2048)) { KeyId = "test" };

    public static EntraTokenValidator Validator()
    {
        var configuration = new OpenIdConnectConfiguration();
        configuration.SigningKeys.Add(Key);
        return new EntraTokenValidator(Options, new FixedMetadata(configuration));
    }

    public static string Bearer(
        string? audience = null, string? issuer = null, string? tenant = null, string? scope = "Finance.Read",
        string? objectId = "user-object-id", DateTime? expires = null, SecurityKey? key = null)
    {
        var claims = new Dictionary<string, object> { ["tid"] = tenant ?? Options.TenantId };

        if (scope is not null) claims["scp"] = scope;
        if (objectId is not null) claims["oid"] = objectId;

        var expiry = expires ?? DateTime.UtcNow.AddMinutes(10);

        return "Bearer " + new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Audience = audience ?? Options.ApiClientId,
            Issuer = issuer ?? Options.Issuer,
            Claims = claims,
            NotBefore = expiry.AddHours(-1),
            IssuedAt = expiry.AddHours(-1),
            Expires = expiry,
            SigningCredentials = new SigningCredentials(key ?? Key, SecurityAlgorithms.RsaSha256),
        });
    }

    private sealed class FixedMetadata(OpenIdConnectConfiguration configuration)
        : IConfigurationManager<OpenIdConnectConfiguration>
    {
        public Task<OpenIdConnectConfiguration> GetConfigurationAsync(CancellationToken cancel) =>
            Task.FromResult(configuration);

        public void RequestRefresh()
        {
        }
    }
}

internal sealed class FakeBackend : IFinanceBackend
{
    public BackendInvoicePage Page { get; set; } = new([], 0);
    public IReadOnlyList<BackendBalance> Balances { get; set; } = [];
    public Exception? Failure { get; set; }
    public int Calls { get; private set; }
    public long LastAfterRecId { get; private set; }

    public Task<BackendInvoicePage> GetOverdueInvoicesAsync(
        OverdueInvoicesRequest request, long afterRecId, string userToken, string correlationId, CancellationToken cancellationToken)
    {
        Calls++;
        LastAfterRecId = afterRecId;
        return Failure is null ? Task.FromResult(Page) : Task.FromException<BackendInvoicePage>(Failure);
    }

    public BackendAging Aging { get; set; } = new([], 0, 0);

    public Task<BackendAging> GetVendorAgingAsync(
        VendorAgingRequest request, string userToken, string correlationId, CancellationToken cancellationToken)
    {
        Calls++;
        return Failure is null ? Task.FromResult(Aging) : Task.FromException<BackendAging>(Failure);
    }

    public Task<IReadOnlyList<BackendBalance>> GetVendorBalancesAsync(
        VendorBalancesRequest request, string userToken, string correlationId, CancellationToken cancellationToken)
    {
        Calls++;
        return Failure is null ? Task.FromResult(Balances) : Task.FromException<IReadOnlyList<BackendBalance>>(Failure);
    }
}

internal sealed class CapturingLogger<T> : ILogger<T>
{
    public List<string> Lines { get; } = [];

    public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
    public bool IsEnabled(LogLevel logLevel) => true;

    public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception,
        Func<TState, Exception?, string> formatter) => Lines.Add(formatter(state, exception) + exception);
}

internal sealed class StubHandler(params Func<HttpResponseMessage>[] responses) : HttpMessageHandler
{
    private int _next;

    public List<(Uri Uri, string Body, string? Authorization)> Requests { get; } = [];

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        Requests.Add((request.RequestUri!, await request.Content!.ReadAsStringAsync(cancellationToken),
            request.Headers.Authorization?.ToString()));
        return responses[Math.Min(_next++, responses.Length - 1)]();
    }

    public static Func<HttpResponseMessage> Reply(HttpStatusCode status, string json = "{}") =>
        () => new HttpResponseMessage(status) { Content = new StringContent(json, Encoding.UTF8, "application/json") };
}

internal sealed class FixedTokenProvider : IDownstreamTokenProvider
{
    public Task<string> GetTokenAsync(string userToken, CancellationToken cancellationToken) =>
        Task.FromResult("downstream-token");
}

internal static class Sample
{
    public static string NewKey() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));

    public static readonly ContinuationToken Paging = new(PagingOptions.FromBase64(NewKey()));

    public const string OverdueBody =
        """{"dataAreaId":"USMF","asOfDate":"2025-01-31","minimumOutstandingAmount":100000,"currencyCode":"INR","pageSize":100}""";

    public const string BalancesBody =
        """{"dataAreaId":"USMF","asOfDate":"2025-01-31","currencyCode":"INR","top":2}""";

    public static OverdueInvoicesRequest OverdueRequest => RequestParser.ParseOverdueInvoices(OverdueBody);

    public static BackendInvoice Invoice(decimal amount = 125000, string due = "2025-01-01", string currency = "INR") =>
        new("V-1001", "Example Vendor", "INV-10001", "2024-12-01", due, currency, amount);

    public static string RepositoryFile(params string[] parts)
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);

        while (directory is not null && !File.Exists(Path.Combine([directory.FullName, "testapp.sln"])))
        {
            directory = directory.Parent;
        }

        return Path.Combine([directory!.FullName, .. parts]);
    }
}
