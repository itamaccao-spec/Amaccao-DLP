using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace DlpUserHelper;

public sealed record Identity(int DeviceId, string DeviceKey);
public sealed record MonFlags(bool TrackAppUsage, bool CaptureClipboard, bool CaptureKeystrokes, bool ScreenWatermark);

// Client tối giản cho helper: đọc danh tính máy từ ProgramData, tải cờ giám sát, gửi hoạt động.
public sealed class HelperClient
{
    private static readonly JsonSerializerOptions Json = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
    };

    private readonly HttpClient _http;

    public HelperClient(Identity id, string serverUrl)
    {
        _http = new HttpClient { BaseAddress = new Uri(serverUrl) };
        _http.DefaultRequestHeaders.Authorization = new("Bearer", $"{id.DeviceId}.{id.DeviceKey}");
    }

    public static Identity? LoadIdentity()
    {
        try
        {
            var path = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData),
                "AmaccaoDlp", "agent.json");
            var id = JsonSerializer.Deserialize<Identity>(File.ReadAllText(path), Json);
            return id is { DeviceId: > 0 } && !string.IsNullOrEmpty(id.DeviceKey) ? id : null;
        }
        catch
        {
            return null;
        }
    }

    // Đọc ServerUrl từ appsettings.json cạnh file chạy (installer đặt cùng thư mục service).
    public static string LoadServerUrl()
    {
        try
        {
            var path = Path.Combine(AppContext.BaseDirectory, "appsettings.json");
            using var doc = JsonDocument.Parse(File.ReadAllText(path));
            if (doc.RootElement.TryGetProperty("Agent", out var agent) &&
                agent.TryGetProperty("ServerUrl", out var url))
                return url.GetString() ?? "http://localhost:4100";
        }
        catch
        {
            // dùng mặc định
        }
        return "http://localhost:4100";
    }

    public async Task<(MonFlags mon, string[] keywords)> GetPolicyAsync(CancellationToken ct)
    {
        var res = await _http.GetAsync("/api/v1/agent/policy", ct);
        res.EnsureSuccessStatusCode();
        var body = await res.Content.ReadFromJsonAsync<ApiResponse<PolicyData>>(Json, ct);
        var m = body?.Data?.Content?.Monitoring;
        var mon = new MonFlags(m?.TrackAppUsage ?? false, m?.CaptureClipboard ?? false,
            m?.CaptureKeystrokes ?? false, m?.ScreenWatermark ?? false);
        return (mon, body?.Data?.Content?.Keywords ?? Array.Empty<string>());
    }

    // Gửi một cảnh báo (sự kiện) — dùng cho khớp từ khoá ở helper.
    public async Task PostEventAsync(string channel, string rule, object detail, CancellationToken ct)
    {
        var body = new
        {
            events = new[]
            {
                new { occurredAt = DateTime.UtcNow.ToString("o"), channel, action = "logged", rule, detail },
            },
        };
        var res = await _http.PostAsJsonAsync("/api/v1/agent/events", body, Json, ct);
        res.EnsureSuccessStatusCode();
    }

    public async Task PostActivitiesAsync(object body, CancellationToken ct)
    {
        var res = await _http.PostAsJsonAsync("/api/v1/agent/activities", body, Json, ct);
        res.EnsureSuccessStatusCode();
    }

    // Admin có đang yêu cầu xem màn hình trực tiếp không.
    public async Task<bool> ShouldCaptureAsync(CancellationToken ct)
    {
        var res = await _http.GetAsync("/api/v1/agent/commands", ct);
        res.EnsureSuccessStatusCode();
        var body = await res.Content.ReadFromJsonAsync<ApiResponse<CommandData>>(Json, ct);
        return body?.Data?.CaptureNow ?? false;
    }

    public async Task PostFrameAsync(byte[] jpeg, CancellationToken ct)
    {
        using var content = new ByteArrayContent(jpeg);
        content.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        var res = await _http.PostAsync("/api/v1/agent/live-frame", content, ct);
        res.EnsureSuccessStatusCode();
    }

    private sealed record ApiResponse<T>(bool Success, T? Data);
    private sealed record PolicyData(ContentData? Content);
    private sealed record ContentData(MonData? Monitoring, string[]? Keywords);
    private sealed record MonData(bool TrackAppUsage, bool CaptureClipboard, bool CaptureKeystrokes, bool ScreenWatermark);
    private sealed record CommandData(bool CaptureNow);
}
