using System.Text;
using FinanceAgent.Core;

namespace FinanceAgent.Tests;

public class ContinuationTokenTests
{
    private static readonly OverdueInvoicesRequest Request = Sample.OverdueRequest;

    private static ContinuationToken Tokens(string key, string? previous = null) =>
        new(PagingOptions.FromBase64(key, previous));

    private static void Rejected(ContinuationToken tokens, string token, OverdueInvoicesRequest? request = null)
    {
        var error = Assert.Throws<FinanceAgentException>(
            () => tokens.Read((request ?? Request) with { ContinuationToken = token }));
        Assert.Equal("INVALID_PARAMETER", error.Code);
    }

    private static string[] Parts(string token) => Encoding.UTF8.GetString(Convert.FromBase64String(token)).Split('|');

    private static string Join(params string[] parts) =>
        Convert.ToBase64String(Encoding.UTF8.GetBytes(string.Join('|', parts)));

    [Fact]
    public void Round_trips()
    {
        var tokens = Sample.Paging;
        var token = tokens.Create(Request, 5637144576);

        Assert.Equal(5637144576, tokens.Read(Request with { ContinuationToken = token }));
        Assert.True(token.Length <= ContinuationToken.MaxLength);
    }

    [Fact]
    public void First_page_has_no_position() => Assert.Equal(0, Sample.Paging.Read(Request));

    [Fact]
    public void Moving_the_position_breaks_the_signature()
    {
        var parts = Parts(Sample.Paging.Create(Request, 10));
        parts[1] = "5000";

        Rejected(Sample.Paging, Join(parts));
    }

    [Fact]
    public void Modified_removed_or_extended_signatures_are_rejected()
    {
        var parts = Parts(Sample.Paging.Create(Request, 10));
        var signature = parts[3];
        var flipped = (signature[0] == '0' ? "1" : "0") + signature[1..];

        foreach (var bad in new[] { flipped, string.Empty, signature[..^2], signature + "00" })
        {
            Rejected(Sample.Paging, Join(parts[0], parts[1], parts[2], bad));
        }

        Rejected(Sample.Paging, Join(parts[0], parts[1], parts[2]));
        Rejected(Sample.Paging, Join([.. parts, "extra"]));
    }

    [Fact]
    public void Unsigned_version_1_tokens_are_rejected()
    {
        var parts = Parts(Sample.Paging.Create(Request, 10));

        Rejected(Sample.Paging, Join("1", parts[1], parts[2]));
    }

    [Fact]
    public void A_token_signed_with_another_key_is_rejected() =>
        Rejected(Sample.Paging, Tokens(Sample.NewKey()).Create(Request, 10));

    [Theory]
    [InlineData("garbage")]
    [InlineData("MXw1fHh4")]
    [InlineData("====")]
    public void Malformed_tokens_are_rejected(string token) => Rejected(Sample.Paging, token);

    [Fact]
    public void Is_bound_to_its_filters()
    {
        var token = Sample.Paging.Create(Request, 10);

        OverdueInvoicesRequest[] others =
        [
            Request with { DataAreaId = "DEMF" },
            Request with { AsOfDate = "2025-02-01" },
            Request with { MinimumOutstandingAmount = 1 },
            Request with { CurrencyCode = "USD" },
            Request with { VendorAccount = "V-1" },
        ];

        foreach (var other in others)
        {
            Rejected(Sample.Paging, token, other);
        }
    }

    [Fact]
    public void The_previous_key_is_accepted_for_reading_during_rotation()
    {
        var oldKey = Sample.NewKey();
        var newKey = Sample.NewKey();
        var issuedBefore = Tokens(oldKey).Create(Request, 10);
        var rotated = Tokens(newKey, oldKey);

        Assert.Equal(10, rotated.Read(Request with { ContinuationToken = issuedBefore }));
        // New tokens use the new key only.
        Rejected(Tokens(oldKey), rotated.Create(Request, 11));
        // Once the previous key is removed, old tokens stop working.
        Rejected(Tokens(newKey), issuedBefore);
    }

    [Theory]
    [InlineData("")]
    [InlineData("not base64 !!")]
    [InlineData("c2hvcnQ=")]
    public void Weak_or_invalid_keys_are_refused_without_echoing_them(string key)
    {
        var error = Assert.Throws<InvalidOperationException>(() => PagingOptions.FromBase64(key));

        Assert.Contains("Paging__SigningKey", error.Message);

        if (key.Length > 0)
        {
            Assert.DoesNotContain(key, error.Message);
        }
    }

    [Fact]
    public void A_weak_previous_key_is_refused() =>
        Assert.Throws<InvalidOperationException>(() => PagingOptions.FromBase64(Sample.NewKey(), "c2hvcnQ="));
}
