using Microsoft.Identity.Client;
using Microsoft.Identity.Client.AppConfig;

namespace FinanceAgent.Core.Security;

public sealed class OboOptions
{
    public required string TenantId { get; init; }
    public required string ClientId { get; init; }

    /// <summary>The D365 Finance token audience.</summary>
    public required string D365Resource { get; init; }

    /// <summary>From a Key Vault reference. Leave empty when a managed identity is used.</summary>
    public string? ClientSecret { get; init; }

    /// <summary>User-assigned managed identity configured as a federated credential on the app registration.</summary>
    public string? ManagedIdentityClientId { get; init; }
}

/// <summary>
/// OAuth 2.0 on-behalf-of exchange, so that D365 applies the user's own roles and company access.
/// There is deliberately no app-only fallback.
/// </summary>
public sealed class OnBehalfOfTokenProvider : IDownstreamTokenProvider
{
    private readonly IConfidentialClientApplication _app;
    private readonly string[] _scopes;

    public OnBehalfOfTokenProvider(OboOptions options)
    {
        var builder = ConfidentialClientApplicationBuilder
            .Create(options.ClientId)
            .WithAuthority(AzureCloudInstance.AzurePublic, options.TenantId);

        if (!string.IsNullOrEmpty(options.ManagedIdentityClientId))
        {
            var identity = ManagedIdentityApplicationBuilder
                .Create(ManagedIdentityId.WithUserAssignedClientId(options.ManagedIdentityClientId))
                .Build();

            builder.WithClientAssertion(async (AssertionRequestOptions request) =>
                (await identity.AcquireTokenForManagedIdentity("api://AzureADTokenExchange")
                    .ExecuteAsync(request.CancellationToken)).AccessToken);
        }
        else if (!string.IsNullOrEmpty(options.ClientSecret))
        {
            builder.WithClientSecret(options.ClientSecret);
        }
        else
        {
            throw new InvalidOperationException("Set Auth__ManagedIdentityClientId or Auth__ClientSecret.");
        }

        _app = builder.Build();
        _scopes = [options.D365Resource.TrimEnd('/') + "/.default"];
    }

    public async Task<string> GetTokenAsync(string userToken, CancellationToken cancellationToken)
    {
        try
        {
            var result = await _app
                .AcquireTokenOnBehalfOf(_scopes, new UserAssertion(userToken))
                .ExecuteAsync(cancellationToken);

            return result.AccessToken;
        }
        catch (MsalUiRequiredException e)
        {
            // Consent, MFA or conditional access must be completed by the user.
            throw FinanceAgentException.AuthenticationRequired(e);
        }
        catch (MsalException e)
        {
            throw FinanceAgentException.UpstreamUnavailable(e);
        }
    }
}
