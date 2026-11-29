using System.Security.Cryptography;
using System.Text;
using FinanceAgent.Core;
using FinanceAgent.Core.Security;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace FinanceAgent.Tests;

/// <summary>Runs the real validator against real signed tokens.</summary>
public class EntraTokenValidatorTests
{
    private static async Task<string> Code(string header, EntraTokenValidator? validator = null)
    {
        var error = await Assert.ThrowsAsync<FinanceAgentException>(
            () => (validator ?? Tokens.Validator()).ValidateAsync(header, CancellationToken.None));
        return error.Code;
    }

    private static Task<Caller> Accept(string header, EntraTokenValidator? validator = null) =>
        (validator ?? Tokens.Validator()).ValidateAsync(header, CancellationToken.None);

    private static RsaSecurityKey Key(string id) => new(RSA.Create(2048)) { KeyId = id };

    private static string Segment(string json) => Base64UrlEncoder.Encode(Encoding.UTF8.GetBytes(json));

    [Fact]
    public async Task Accepts_a_delegated_token_and_returns_the_user()
    {
        var header = Tokens.Bearer();

        var caller = await Accept(header);

        Assert.Equal("user-object-id", caller.ObjectId);
        Assert.Equal(header["Bearer ".Length..], caller.Token);
    }

    [Fact]
    public async Task Accepts_the_application_id_uri_as_audience() =>
        await Accept(Tokens.Bearer(audience: $"api://{Tokens.Options.ApiClientId}"));

    [Fact]
    public async Task Accepts_the_required_scope_among_several() =>
        await Accept(Tokens.Bearer(scope: "Other.Read Finance.Read"));

    [Fact]
    public async Task Rejects_a_signature_that_does_not_match_the_content()
    {
        var parts = Tokens.Bearer().Split('.');
        var other = Tokens.Bearer(objectId: "someone-else").Split('.');

        // Another user's claims with the first token's signature, under the same key id.
        Assert.Equal("AUTHENTICATION_REQUIRED", await Code($"{parts[0]}.{other[1]}.{parts[2]}"));
    }

    [Fact]
    public async Task Rejects_another_key_that_claims_a_known_key_id() =>
        Assert.Equal("AUTHENTICATION_REQUIRED", await Code(Tokens.Bearer(key: Key("test"))));

    [Fact]
    public async Task Rejects_unsigned_tokens()
    {
        var payload = Tokens.Bearer().Split('.')[1];

        Assert.Equal("AUTHENTICATION_REQUIRED",
            await Code($"Bearer {Segment("""{"alg":"none","typ":"JWT"}""")}.{payload}."));
    }

    [Fact]
    public async Task Rejects_a_symmetric_algorithm()
    {
        var key = new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(32)) { KeyId = "test" };
        var token = new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Audience = Tokens.Options.ApiClientId,
            Issuer = Tokens.Options.Issuer,
            Claims = new Dictionary<string, object>
            {
                ["tid"] = Tokens.Options.TenantId, ["oid"] = "user-object-id", ["scp"] = "Finance.Read",
            },
            Expires = DateTime.UtcNow.AddMinutes(5),
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256),
        });

        Assert.Equal("AUTHENTICATION_REQUIRED", await Code("Bearer " + token));
    }

    [Theory]
    [InlineData(-3, false)]
    [InlineData(-1, true)] // inside the two-minute clock skew
    public async Task Enforces_expiry_with_a_small_clock_skew(int minutes, bool accepted)
    {
        var header = Tokens.Bearer(expires: DateTime.UtcNow.AddMinutes(minutes));

        if (accepted)
        {
            await Accept(header);
        }
        else
        {
            Assert.Equal("AUTHENTICATION_REQUIRED", await Code(header));
        }
    }

    [Fact]
    public async Task Rejects_a_token_that_is_not_valid_yet() =>
        // Tokens.Bearer sets not-before one hour ahead of the expiry.
        Assert.Equal("AUTHENTICATION_REQUIRED", await Code(Tokens.Bearer(expires: DateTime.UtcNow.AddHours(2))));

    [Fact]
    public async Task Rejects_a_token_without_an_expiry()
    {
        var handler = new JsonWebTokenHandler { SetDefaultTimesOnTokenCreation = false };
        var token = handler.CreateToken(new SecurityTokenDescriptor
        {
            Audience = Tokens.Options.ApiClientId,
            Issuer = Tokens.Options.Issuer,
            Claims = new Dictionary<string, object>
            {
                ["tid"] = Tokens.Options.TenantId, ["oid"] = "user-object-id", ["scp"] = "Finance.Read",
            },
            SigningCredentials = new SigningCredentials(Tokens.Key, SecurityAlgorithms.RsaSha256),
        });

        Assert.Equal("AUTHENTICATION_REQUIRED", await Code("Bearer " + token));
    }

    [Fact]
    public async Task Rejects_the_wrong_tenant_audience_or_issuer()
    {
        string[] headers =
        [
            Tokens.Bearer(tenant: "33333333-3333-3333-3333-333333333333"),
            Tokens.Bearer(audience: "33333333-3333-3333-3333-333333333333"),
            Tokens.Bearer(audience: "https://graph.microsoft.com"),
            Tokens.Bearer(issuer: "https://login.microsoftonline.com/common/v2.0"),
            Tokens.Bearer(issuer: $"https://sts.windows.net/{Tokens.Options.TenantId}/"),
        ];

        foreach (var header in headers)
        {
            Assert.Equal("AUTHENTICATION_REQUIRED", await Code(header));
        }
    }

    [Theory]
    [InlineData(null)] // app-only tokens carry roles, not scp
    [InlineData("")]
    [InlineData("Finance.Write")]
    [InlineData("Finance.ReadWrite")]
    [InlineData("finance.read")]
    public async Task Denies_a_token_without_the_exact_delegated_scope(string? scope) =>
        Assert.Equal("AUTHORIZATION_DENIED", await Code(Tokens.Bearer(scope: scope)));

    [Fact]
    public async Task Rejects_a_token_without_a_tenant_claim()
    {
        var token = new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Audience = Tokens.Options.ApiClientId,
            Issuer = Tokens.Options.Issuer,
            Claims = new Dictionary<string, object> { ["oid"] = "user-object-id", ["scp"] = "Finance.Read" },
            Expires = DateTime.UtcNow.AddMinutes(5),
            SigningCredentials = new SigningCredentials(Tokens.Key, SecurityAlgorithms.RsaSha256),
        });

        Assert.Equal("AUTHENTICATION_REQUIRED", await Code("Bearer " + token));
    }

    // --- Key rotation, through the same ConfigurationManager the Functions app registers -----------

    private sealed class RotatingKeys(params SecurityKey[] initial)
        : IConfigurationRetriever<OpenIdConnectConfiguration>, IDocumentRetriever
    {
        public SecurityKey[] Published { get; set; } = initial;
        public bool Unavailable { get; set; }
        public int Fetches;

        public Task<OpenIdConnectConfiguration> GetConfigurationAsync(
            string address, IDocumentRetriever retriever, CancellationToken cancel)
        {
            Interlocked.Increment(ref Fetches);

            if (Unavailable)
            {
                throw new IOException("metadata endpoint unreachable");
            }

            var configuration = new OpenIdConnectConfiguration { Issuer = Tokens.Options.Issuer };

            foreach (var key in Published)
            {
                configuration.SigningKeys.Add(key);
            }

            return Task.FromResult(configuration);
        }

        public Task<string> GetDocumentAsync(string address, CancellationToken cancel) => Task.FromResult(string.Empty);

        public EntraTokenValidator Validator() => new(Tokens.Options,
            new ConfigurationManager<OpenIdConnectConfiguration>("https://metadata.example.test", this, this));
    }

    /// <summary>The refresh runs in the background, so the new key is usable shortly afterwards.</summary>
    private static async Task<Caller> Eventually(EntraTokenValidator validator, string header)
    {
        for (var attempt = 0; ; attempt++)
        {
            try
            {
                return await Accept(header, validator);
            }
            catch (FinanceAgentException) when (attempt < 100)
            {
                await Task.Delay(50);
            }
        }
    }

    [Fact]
    public async Task Picks_up_a_rotated_signing_key_without_a_restart()
    {
        var oldKey = Key("old");
        var newKey = Key("new");
        var keys = new RotatingKeys(oldKey);
        var validator = keys.Validator();
        await Accept(Tokens.Bearer(key: oldKey), validator);

        keys.Published = [newKey];

        await Eventually(validator, Tokens.Bearer(key: newKey));
        Assert.True(keys.Fetches >= 2);
        Assert.Equal("AUTHENTICATION_REQUIRED", await Code(Tokens.Bearer(key: oldKey), validator));
    }

    [Fact]
    public async Task An_unknown_key_is_rejected_and_refreshes_are_throttled()
    {
        var keys = new RotatingKeys(Key("old"));
        var validator = keys.Validator();
        var forged = Tokens.Bearer(key: Key("attacker"));

        for (var i = 0; i < 20; i++)
        {
            Assert.Equal("AUTHENTICATION_REQUIRED", await Code(forged, validator));
        }

        await Task.Delay(200);
        // The initial load plus at most one forced refresh, however many bad tokens arrive.
        Assert.InRange(keys.Fetches, 1, 2);
    }

    [Fact]
    public async Task A_failed_refresh_keeps_the_keys_already_loaded()
    {
        var key = Key("old");
        var keys = new RotatingKeys(key);
        var validator = keys.Validator();
        await Accept(Tokens.Bearer(key: key), validator);

        keys.Unavailable = true;

        // An unknown key forces a refresh, which now fails.
        Assert.Equal("AUTHENTICATION_REQUIRED", await Code(Tokens.Bearer(key: Key("new")), validator));
        await Task.Delay(200);
        await Accept(Tokens.Bearer(key: key), validator);
    }

    [Fact]
    public async Task Unavailable_metadata_is_reported_as_retryable_not_as_a_bad_token()
    {
        var keys = new RotatingKeys(Key("old")) { Unavailable = true };

        Assert.Equal("UPSTREAM_UNAVAILABLE", await Code(Tokens.Bearer(), keys.Validator()));
    }
}
