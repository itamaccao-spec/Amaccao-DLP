using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Options;

namespace DlpAgent;

// Nơi DUY NHẤT agent gọi server. Bọc/giải bọc ApiResponse { success, data, error }.
public sealed class DlpApiClient
{
    private readonly HttpClient _http;
    private static readonly JsonSerializerOptions Json = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
    };

    public DlpApiClient(IOptions<AgentOptions> options)
    {
        _http = new HttpClient { BaseAddress = new Uri(options.Value.ServerUrl) };
    }

    public async Task<EnrollResult> EnrollAsync(object body, CancellationToken ct)
    {
        var res = await _http.PostAsJsonAsync("/api/v1/agent/enroll", body, Json, ct);
        res.EnsureSuccessStatusCode();
        return Unwrap(await res.Content.ReadFromJsonAsync<ApiResponse<EnrollResult>>(Json, ct));
    }

    public async Task<HeartbeatResult> HeartbeatAsync(int deviceId, string deviceKey, object body, CancellationToken ct)
    {
        using var req = new HttpRequestMessage(HttpMethod.Post, "/api/v1/agent/heartbeat")
        {
            Content = JsonContent.Create(body, options: Json),
        };
        req.Headers.Authorization = new("Bearer", $"{deviceId}.{deviceKey}");
        var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
        return Unwrap(await res.Content.ReadFromJsonAsync<ApiResponse<HeartbeatResult>>(Json, ct));
    }

    private static T Unwrap<T>(ApiResponse<T>? body)
    {
        if (body is null || !body.Success || body.Data is null)
            throw new InvalidOperationException(body?.Error?.Message ?? "Phản hồi server không hợp lệ");
        return body.Data;
    }
}

public sealed record ApiResponse<T>(bool Success, T? Data, ApiError? Error);
public sealed record ApiError(string Message);
public sealed record EnrollResult(int DeviceId, string DeviceKey);
public sealed record HeartbeatResult(int PolicyVersion, string Mode, string? LatestAgentVersion);
