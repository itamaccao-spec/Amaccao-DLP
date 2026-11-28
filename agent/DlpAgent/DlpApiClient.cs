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
        using var req = Authed(HttpMethod.Post, "/api/v1/agent/heartbeat", deviceId, deviceKey, body);
        var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
        return Unwrap(await res.Content.ReadFromJsonAsync<ApiResponse<HeartbeatResult>>(Json, ct));
    }

    public async Task<EffectivePolicy> GetPolicyAsync(int deviceId, string deviceKey, CancellationToken ct)
    {
        using var req = Authed(HttpMethod.Get, "/api/v1/agent/policy", deviceId, deviceKey, null);
        var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
        return Unwrap(await res.Content.ReadFromJsonAsync<ApiResponse<EffectivePolicy>>(Json, ct));
    }

    public async Task SendEventsAsync(int deviceId, string deviceKey, object body, CancellationToken ct)
    {
        using var req = Authed(HttpMethod.Post, "/api/v1/agent/events", deviceId, deviceKey, body);
        var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
    }

    public async Task<CommandsResult> GetCommandsAsync(int deviceId, string deviceKey, CancellationToken ct)
    {
        using var req = Authed(HttpMethod.Get, "/api/v1/agent/commands", deviceId, deviceKey, null);
        var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
        return Unwrap(await res.Content.ReadFromJsonAsync<ApiResponse<CommandsResult>>(Json, ct));
    }

    public async Task PostCommandResultAsync(int deviceId, string deviceKey, int id, string status, string result, CancellationToken ct)
    {
        using var req = Authed(HttpMethod.Post, $"/api/v1/agent/commands/{id}/result", deviceId, deviceKey, new { status, result });
        var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
    }

    public async Task SendActivitiesAsync(int deviceId, string deviceKey, object body, CancellationToken ct)
    {
        using var req = Authed(HttpMethod.Post, "/api/v1/agent/activities", deviceId, deviceKey, body);
        var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
    }

    public async Task SendInventoryAsync(int deviceId, string deviceKey, object body, CancellationToken ct)
    {
        using var req = Authed(HttpMethod.Post, "/api/v1/agent/inventory", deviceId, deviceKey, body);
        var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
    }

    public async Task SendBackupAsync(int deviceId, string deviceKey, object body, CancellationToken ct)
    {
        using var req = Authed(HttpMethod.Post, "/api/v1/agent/backup", deviceId, deviceKey, body);
        var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
    }

    public async Task DownloadPackageAsync(int deviceId, string deviceKey, string destPath, CancellationToken ct)
    {
        using var req = Authed(HttpMethod.Get, "/api/v1/agent/download", deviceId, deviceKey, null);
        var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
        await using var fs = File.Create(destPath);
        await res.Content.CopyToAsync(fs, ct);
    }

    private static HttpRequestMessage Authed(HttpMethod method, string url, int deviceId, string deviceKey, object? body)
    {
        var req = new HttpRequestMessage(method, url);
        if (body is not null) req.Content = JsonContent.Create(body, options: Json);
        req.Headers.Authorization = new("Bearer", $"{deviceId}.{deviceKey}");
        return req;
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
public sealed record CommandsResult(bool CaptureNow, RemoteCommand[]? Commands);
public sealed record RemoteCommand(int Id, string Type, Dictionary<string, JsonElement>? Args);

public sealed record EnrollResult(int DeviceId, string DeviceKey);
public sealed record HeartbeatResult(int PolicyVersion, string Mode, string? LatestAgentVersion);

// Chính sách hiệu lực agent tải về. Danh sách có thể null khi server trả thiếu → coi như rỗng.
public sealed record EffectivePolicy(int Version, string Mode, PolicyContent Content, string? EncryptionKey);
public sealed record PolicyContent(
    string[]? BannedExtensions,
    string[]? BlockedApps,
    string[]? AllowedDomains,
    string[]? BlockedDomains,
    string[]? AllowedPrinters,
    string[]? AllowedUsbSerials,
    string[]? Keywords,
    MonitoringFlags? Monitoring);

public sealed record MonitoringFlags(
    bool BlockUsbWrite,
    bool LogFileOps,
    bool LogWebHistory,
    bool TrackAppUsage,
    bool CaptureKeystrokes,
    bool CaptureClipboard,
    bool EncryptOnSend,
    bool BackupEditedFiles,
    bool ScreenWatermark);
