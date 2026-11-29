using System.Globalization;
using System.Security.Cryptography;
using System.Text;

namespace FinanceAgent.Core;

/// <summary>
/// Opaque paging token: the last record position plus a fingerprint of the filters, so a token
/// cannot be reused with a different query. It grants no access; every page is authorized again.
/// </summary>
public static class ContinuationToken
{
    public const int MaxLength = 2048;

    public static string Create(OverdueInvoicesRequest request, long afterRecId)
    {
        var text = string.Create(CultureInfo.InvariantCulture, $"1|{afterRecId}|{Fingerprint(request)}");
        return Convert.ToBase64String(Encoding.UTF8.GetBytes(text));
    }

    /// <summary>Returns the position to continue after, or 0 for the first page.</summary>
    public static long Read(OverdueInvoicesRequest request)
    {
        if (request.ContinuationToken is null)
        {
            return 0;
        }

        var buffer = new byte[MaxLength];

        if (Convert.TryFromBase64String(request.ContinuationToken, buffer, out var length))
        {
            var parts = Encoding.UTF8.GetString(buffer, 0, length).Split('|');

            if (parts.Length == 3
                && parts[0] == "1"
                && long.TryParse(parts[1], NumberStyles.None, CultureInfo.InvariantCulture, out var recId)
                && recId > 0
                && parts[2] == Fingerprint(request))
            {
                return recId;
            }
        }

        throw FinanceAgentException.InvalidParameter("continuationToken is not valid for this request.");
    }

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
