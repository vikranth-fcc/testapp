using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace FinanceAgent.Core.Security;

public sealed class AuthOptions
{
    public required string TenantId { get; init; }
    public required string ApiClientId { get; init; }
    public required string RequiredScope { get; init; }

    public string Issuer => $"https://login.microsoftonline.com/{TenantId}/v2.0";
}

public sealed record Caller(string ObjectId, string Token);

/// <summary>
/// Accepts only delegated Entra ID v2.0 user tokens from the configured tenant, issued for this API
/// with the required scope. App-only tokens are rejected.
/// </summary>
public sealed class EntraTokenValidator(
    AuthOptions options, IConfigurationManager<OpenIdConnectConfiguration> metadata)
{
    private readonly JsonWebTokenHandler _handler = new();

    public async Task<Caller> ValidateAsync(string? authorizationHeader, CancellationToken cancellationToken)
    {
        const string prefix = "Bearer ";

        if (authorizationHeader is null || !authorizationHeader.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
        {
            throw FinanceAgentException.AuthenticationRequired();
        }

        var token = authorizationHeader[prefix.Length..].Trim();
        var result = await ValidateTokenAsync(token, cancellationToken);

        if (result.Exception is SecurityTokenSignatureKeyNotFoundException)
        {
            // Signing keys rotate. Refresh once and retry.
            metadata.RequestRefresh();
            result = await ValidateTokenAsync(token, cancellationToken);
        }

        if (!result.IsValid || result.SecurityToken is not JsonWebToken jwt)
        {
            throw FinanceAgentException.AuthenticationRequired(result.Exception);
        }

        if (Claim(jwt, "tid") != options.TenantId || Claim(jwt, "oid") is not { Length: > 0 } objectId)
        {
            throw FinanceAgentException.AuthenticationRequired();
        }

        var scopes = Claim(jwt, "scp")?.Split(' ', StringSplitOptions.RemoveEmptyEntries) ?? [];

        return scopes.Contains(options.RequiredScope, StringComparer.Ordinal)
            ? new Caller(objectId, token)
            : throw FinanceAgentException.AuthorizationDenied();
    }

    private async Task<TokenValidationResult> ValidateTokenAsync(string token, CancellationToken cancellationToken)
    {
        OpenIdConnectConfiguration configuration;

        try
        {
            configuration = await metadata.GetConfigurationAsync(cancellationToken);
        }
        catch (InvalidOperationException e)
        {
            throw FinanceAgentException.UpstreamUnavailable(e);
        }

        return await _handler.ValidateTokenAsync(token, new TokenValidationParameters
        {
            ValidIssuer = options.Issuer,
            ValidAudiences = [options.ApiClientId, $"api://{options.ApiClientId}"],
            IssuerSigningKeys = configuration.SigningKeys,
            ValidAlgorithms = [SecurityAlgorithms.RsaSha256],
            RequireSignedTokens = true,
            RequireExpirationTime = true,
            ValidateIssuerSigningKey = true,
            ClockSkew = TimeSpan.FromMinutes(2),
        });
    }

    private static string? Claim(JsonWebToken jwt, string name) =>
        jwt.TryGetPayloadValue<string>(name, out var value) ? value : null;
}
