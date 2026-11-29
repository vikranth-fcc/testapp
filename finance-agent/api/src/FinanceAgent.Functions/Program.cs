using FinanceAgent.Core;
using FinanceAgent.Core.Security;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults()
    .ConfigureServices((context, services) =>
    {
        var configuration = context.Configuration;

        // Missing settings stop the app at startup instead of failing per request.
        string Required(string key) => configuration[key] is { Length: > 0 } value
            ? value
            : throw new InvalidOperationException($"Setting '{key.Replace(":", "__")}' is required.");

        int Positive(string key, int fallback) =>
            int.TryParse(configuration[key], out var value) && value > 0 ? value : fallback;

        var auth = new AuthOptions
        {
            TenantId = Required("Auth:TenantId"),
            ApiClientId = Required("Auth:ApiClientId"),
            RequiredScope = Required("Auth:RequiredScope"),
        };

        var baseUrl = new Uri(Required("D365:BaseUrl"), UriKind.Absolute);

        if (baseUrl.Scheme != Uri.UriSchemeHttps)
        {
            throw new InvalidOperationException("Setting 'D365__BaseUrl' must use HTTPS.");
        }

        var d365 = new D365Options
        {
            BaseUrl = baseUrl,
            Timeout = TimeSpan.FromSeconds(Positive("Http:TimeoutSeconds", 30)),
        };

        var obo = new OboOptions
        {
            TenantId = auth.TenantId,
            ClientId = auth.ApiClientId,
            D365Resource = Required("D365:Resource"),
            ClientSecret = configuration["Auth:ClientSecret"],
            ManagedIdentityClientId = configuration["Auth:ManagedIdentityClientId"],
        };

        var paging = PagingOptions.FromBase64(
            Required("Paging:SigningKey"), configuration["Paging:PreviousSigningKey"]);

        services.AddSingleton(auth);
        services.AddSingleton(paging);
        services.AddSingleton<ContinuationToken>();
        services.AddSingleton(d365);
        services.AddSingleton(TimeProvider.System);
        services.AddSingleton<IConfigurationManager<OpenIdConnectConfiguration>>(
            new ConfigurationManager<OpenIdConnectConfiguration>(
                $"{auth.Issuer}/.well-known/openid-configuration",
                new OpenIdConnectConfigurationRetriever()));
        services.AddSingleton<EntraTokenValidator>();
        services.AddSingleton<IDownstreamTokenProvider>(new OnBehalfOfTokenProvider(obo));

        services.AddHttpClient<IFinanceBackend, D365FinanceBackend>(client =>
            {
                // The backend applies its own per-attempt timeout.
                client.Timeout = Timeout.InfiniteTimeSpan;
            })
            .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
            {
                AllowAutoRedirect = false,
                UseCookies = false,
                PooledConnectionLifetime = TimeSpan.FromMinutes(5),
            });

        services.AddTransient<FinanceAgentOperations>();
        services.AddTransient<ApiPipeline>();
    })
    .Build();

host.Run();
