namespace FinanceAgent.Core;

/// <summary>
/// An error from the documented error contract. Messages are fixed text so that
/// upstream details, tokens and data never reach the caller.
/// </summary>
public sealed class FinanceAgentException : Exception
{
    private FinanceAgentException(string code, int status, bool retryable, string message, Exception? inner)
        : base(message, inner)
    {
        Code = code;
        Status = status;
        Retryable = retryable;
    }

    public string Code { get; }
    public int Status { get; }
    public bool Retryable { get; }

    public static FinanceAgentException AuthenticationRequired(Exception? inner = null) =>
        new("AUTHENTICATION_REQUIRED", 401, false, "Sign in is required.", inner);

    public static FinanceAgentException AuthorizationDenied(Exception? inner = null) =>
        new("AUTHORIZATION_DENIED", 403, false, "The requested company or data is not available to this user.", inner);

    public static FinanceAgentException InvalidParameter(string detail = "One or more request values are invalid.") =>
        new("INVALID_PARAMETER", 400, false, detail, null);

    public static FinanceAgentException CompanyContextRequired() =>
        new("COMPANY_CONTEXT_REQUIRED", 400, false, "A legal entity (dataAreaId) is required.", null);

    public static FinanceAgentException ResultLimitExceeded() =>
        new("RESULT_LIMIT_EXCEEDED", 400, false, "The result is too large. Narrow the request.", null);

    public static FinanceAgentException D365ValidationFailed(Exception? inner = null) =>
        new("D365_VALIDATION_FAILED", 422, false, "D365 Finance could not process the request.", inner);

    public static FinanceAgentException UpstreamUnavailable(Exception? inner = null) =>
        new("UPSTREAM_UNAVAILABLE", 503, true, "D365 Finance is unavailable. Try again later.", inner);

    public static FinanceAgentException Timeout(Exception? inner = null) =>
        new("TIMEOUT", 504, true, "D365 Finance did not respond in time.", inner);
}
