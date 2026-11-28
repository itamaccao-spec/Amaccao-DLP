using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Runtime.Versioning;

namespace DlpAgent;

[SupportedOSPlatform("windows")]
public static class ScreenCapturer
{
    [DllImport("user32.dll")]
    private static extern int GetSystemMetrics(int index);

    // Chụp màn hình chính -> JPEG base64. Lỗi thì trả null (không được làm sập luồng chính).
    // shortcut: chạy như Windows Service (session 0) sẽ ra ảnh đen; ảnh thật cần helper chạy
    // trong phiên user. Khi chạy console/đăng nhập thì chụp đúng. Nâng cấp helper ở bước 12.
    public static string? CaptureJpegBase64(long quality = 50)
    {
        try
        {
            int w = GetSystemMetrics(0), h = GetSystemMetrics(1); // SM_CXSCREEN, SM_CYSCREEN
            if (w <= 0 || h <= 0) return null;
            using var bmp = new Bitmap(w, h);
            using (var g = Graphics.FromImage(bmp)) g.CopyFromScreen(0, 0, 0, 0, bmp.Size);
            var codec = ImageCodecInfo.GetImageEncoders().First(c => c.FormatID == ImageFormat.Jpeg.Guid);
            using var p = new EncoderParameters(1);
            p.Param[0] = new EncoderParameter(Encoder.Quality, quality);
            using var ms = new MemoryStream();
            bmp.Save(ms, codec, p);
            return Convert.ToBase64String(ms.ToArray());
        }
        catch
        {
            return null;
        }
    }
}
