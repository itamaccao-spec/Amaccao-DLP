using System.Drawing;
using System.Drawing.Imaging;
using System.Windows.Forms;

namespace DlpUserHelper;

// Xem màn hình trực tiếp (near-live). Khi admin bật, server trả captureNow=true; helper chụp
// ~1.5 giây/khung và tải lên. Khi không ai xem thì chỉ hỏi lệnh mỗi 8 giây.
public sealed class LiveCapturer
{
    private readonly HelperClient _client;

    public LiveCapturer(HelperClient client) => _client = client;

    public async Task RunAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            bool live = false;
            try { live = await _client.ShouldCaptureAsync(ct); }
            catch { /* mất mạng -> thử lại sau */ }

            if (live)
            {
                var jpg = CaptureJpeg();
                if (jpg is not null)
                {
                    try { await _client.PostFrameAsync(jpg, ct); }
                    catch { /* bỏ khung này */ }
                }
                await Delay(1500, ct);
            }
            else
            {
                await Delay(8000, ct);
            }
        }
    }

    private static byte[]? CaptureJpeg()
    {
        try
        {
            var b = Screen.PrimaryScreen?.Bounds ?? Rectangle.Empty;
            if (b.Width <= 0 || b.Height <= 0) return null;
            using var bmp = new Bitmap(b.Width, b.Height);
            using (var g = Graphics.FromImage(bmp)) g.CopyFromScreen(b.Location, Point.Empty, b.Size);
            var codec = ImageCodecInfo.GetImageEncoders().First(c => c.FormatID == ImageFormat.Jpeg.Guid);
            using var p = new EncoderParameters(1);
            p.Param[0] = new EncoderParameter(Encoder.Quality, 40L);
            using var ms = new MemoryStream();
            bmp.Save(ms, codec, p);
            return ms.ToArray();
        }
        catch
        {
            return null;
        }
    }

    private static async Task Delay(int ms, CancellationToken ct)
    {
        try { await Task.Delay(ms, ct); }
        catch (OperationCanceledException) { }
    }
}
