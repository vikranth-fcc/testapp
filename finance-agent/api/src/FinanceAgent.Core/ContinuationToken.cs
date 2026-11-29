using System.Globalization;
using System.Security.Cryptography;
using System.Text;

namespace FinanceAgent.Core;

/// <summary>Keys that sign continuation tokens. Deliberately not a record, so keys are never printed.</summary>
public sealed class PagingOptions
{
    public const int MinKeyBytes = 32;

    private PagingOptions(byte[] signingKey, byte[]? previousSigningKey)
    {
        SigningKey = signingKey;
        PreviousSigningKey = previousSigningKey;
    }

    internal byte[] SigningKey { get; }

    /// <summary>Accepted for reading only, while a key is being rotated.</summary>
    internal byte[]? PreviousSigningKey { get; }

    /// <param name="signingKey">Base64 of at least 32 random bytes.</param>
    /// <param name="previousSigningKey">The key being replaced, or null.</param>
    public static PagingOptions FromBase64(string signingKey, string? previousSigningKey = null) => new(
        Decode(signingKey, "Paging__SigningKey"),
        string.IsNullOrEmpty(previousSigningKey) ? null : Decode(previousSigningKey, "Paging__PreviousSigningKey"));

    private static byte[] Decode(string value, string setting)
    {
        // The message names the setting only. The value must not reach logs.
        var invalid = $"Setting '{setting}' must be base64 of at least {MinKeyBytes} random bytes.";
        var buffer = new byte[value.Length];

        return Convert.TryFromBase64String(value, buffer, out var length) && length >= MinKeyBytes
            ? buffer[..length]
            : throw new InvalidOperationException(invalid);
    }
}

/// <summary>
/// Opaque paging token: the last record position and a fingerprint of the filters, signed with
/// HMAC-SHA256. A caller cannot move the position, which would silently skip records, or reuse the
/// token with another query. It grants no access; every page is authenticated and authorized again.
/// </summary>
public sealed class ContinuationToken(PagingOptions options)
{
    public const int MaxLength = 2048;

    private const string Version = "2";

    public string Create(OverdueInvoicesRequest request, long afterRecId)
    {
        var payload = string.Create(CultureInfo.InvariantCulture, $"{Version}|{afterRecId}|{Fingerprint(request)}");
        var signature = Convert.ToHexString(Sign(options.SigningKey, payload));
        return Convert.ToBase64String(Encoding.UTF8.GetBytes($"{payload}|{signature}"));
    }

    /// <summary>Returns the position to continue after, or 0 for the first page.</summary>
    public long Read(OverdueInvoicesRequest request)
    {
        if (request.ContinuationToken is null)
        {
            return 0;
        }

        var buffer = new byte[MaxLength];

        // Only the exact text that was issued: no added white space or alternative padding bits.
        if (Convert.TryFromBase64String(request.ContinuationToken, buffer, out var length)
            && Convert.ToBase64String(buffer, 0, length) == request.ContinuationToken)
        {
            var parts = Encoding.UTF8.GetString(buffer, 0, length).Split('|');

            if (parts.Length == 4
                && parts[0] == Version
                && IsSigned($"{parts[0]}|{parts[1]}|{parts[2]}", parts[3])
                && long.TryParse(parts[1], NumberStyles.None, CultureInfo.InvariantCulture, out var recId)
                && recId > 0
                && parts[2] == Fingerprint(request))
            {
                return recId;
            }
        }

        throw FinanceAgentException.InvalidParameter("continuationToken is not valid for this request.");
    }

    private bool IsSigned(string payload, string signature)
    {
        var actual = Encoding.UTF8.GetBytes(signature);

        return Matches(options.SigningKey, payload, actual)
            || (options.PreviousSigningKey is { } previous && Matches(previous, payload, actual));
    }

    private static bool Matches(byte[] key, string payload, byte[] actual) =>
        CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(Convert.ToHexString(Sign(key, payload))), actual);

    private static byte[] Sign(byte[] key, string payload) =>
        HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(payload));

    private static string Fingerprint(OverdueInvoicesRequest r)
    {
        // G29 drops trailing zeros so that 100000 and 100000.00 give the same fingerprint.
        var filters = string.Join('\n',
            r.DataAreaId.ToUpperInvariant(),
            r.AsOfDate,
            r.MinimumOutstandingAmount.ToString("G29", CultureInfo.InvariantCulture),
            r.CurrencyCode,
            r.VendorAccount?.ToUpperInvariant() ?? string.Empty);

        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(filters)));
    }
}
