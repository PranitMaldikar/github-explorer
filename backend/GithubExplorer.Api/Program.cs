using GithubExplorer.Api.Endpoints;
using GithubExplorer.Api.Infrastructure;
using GithubExplorer.Api.Options;
using GithubExplorer.Api.Services;
using Microsoft.AspNetCore.Http.Json;
using Microsoft.Extensions.Options;
using System.Text.Json;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);

// ── Options ───────────────────────────────────────────────────────────────────
builder.Services
    .AddOptions<GitHubOptions>()
    .Bind(builder.Configuration.GetSection(GitHubOptions.SectionName))
    .ValidateDataAnnotations()
    .ValidateOnStart();

// Allow a GITHUB_PAT environment variable to override the (usually empty) config value.
// This keeps secrets out of source while staying friendly for local dev.
builder.Services.PostConfigure<GitHubOptions>(opts =>
{
    var envToken = Environment.GetEnvironmentVariable("GITHUB_PAT");
    if (!string.IsNullOrWhiteSpace(envToken))
    {
        opts.PersonalAccessToken = envToken;
    }
});

// ── JSON ──────────────────────────────────────────────────────────────────────
builder.Services.Configure<JsonOptions>(o =>
{
    o.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    o.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
});

// ── Typed HttpClient with standard resilience pipeline ────────────────────────
builder.Services.AddHttpClient<IGitHubService, GitHubService>((sp, client) =>
{
    var opts = sp.GetRequiredService<IOptions<GitHubOptions>>().Value;
    client.BaseAddress = new Uri(opts.BaseUrl);
    client.Timeout = TimeSpan.FromSeconds(opts.TimeoutSeconds);

    client.DefaultRequestHeaders.UserAgent.ParseAdd(opts.UserAgent);
    client.DefaultRequestHeaders.Accept.ParseAdd("application/vnd.github+json");
    client.DefaultRequestHeaders.Add("X-GitHub-Api-Version", "2022-11-28");

    if (!string.IsNullOrWhiteSpace(opts.PersonalAccessToken))
    {
        client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", opts.PersonalAccessToken);
    }
})
// Standard resilience: retry on transient failures with jittered backoff + circuit breaker.
// Configured with conservative defaults so we don't amplify load against an already-stressed upstream.
.AddStandardResilienceHandler();

// ── Cross-cutting services ────────────────────────────────────────────────────
builder.Services.AddMemoryCache();
builder.Services.AddExceptionHandler<GitHubExceptionHandler>();
builder.Services.AddProblemDetails();
builder.Services.AddHealthChecks();

builder.Services.AddCors(options =>
{
    var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
                  ?? new[] { "http://localhost:5173" };

    options.AddPolicy("frontend", policy => policy
        .WithOrigins(origins)
        .WithMethods("GET")
        .AllowAnyHeader());
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new() { Title = "GitHub Explorer API", Version = "v1" });
});

var app = builder.Build();

// ── Pipeline ──────────────────────────────────────────────────────────────────
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCors("frontend");

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "GitHub Explorer API v1");
        c.RoutePrefix = "swagger";
    });
}

app.MapHealthChecks("/health");
app.MapGitHubEndpoints();

app.Run();

// Exposed for integration testing via WebApplicationFactory<Program>.
public partial class Program { }
