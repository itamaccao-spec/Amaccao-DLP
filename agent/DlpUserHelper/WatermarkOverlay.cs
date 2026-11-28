using System.Drawing;
using System.Windows.Forms;

namespace DlpUserHelper;

// Dán watermark (tên user + máy + giờ) mờ, lặp chéo khắp màn hình chính. Chống chụp ảnh màn hình
// bằng điện thoại. Click-through (không cản thao tác). Bật/tắt theo monitoring.screenWatermark.
// shortcut: chỉ màn hình chính; app fullscreen/topmost có thể che. Đa màn hình bổ sung sau.
public sealed class WatermarkOverlay : Form
{
    private readonly PolicyCache _policy;
    private readonly System.Windows.Forms.Timer _timer = new() { Interval = 2000 };

    public WatermarkOverlay(PolicyCache policy)
    {
        _policy = policy;
        FormBorderStyle = FormBorderStyle.None;
        ShowInTaskbar = false;
        TopMost = true;
        Enabled = false; // không nhận input
        StartPosition = FormStartPosition.Manual;
        Bounds = Screen.PrimaryScreen?.Bounds ?? new Rectangle(0, 0, 1920, 1080);
        BackColor = Color.Black;
        TransparencyKey = Color.Black; // nền đen -> trong suốt, chỉ còn chữ
        _timer.Tick += (_, _) => Tick();
        _timer.Start();
    }

    private void Tick()
    {
        var on = _policy.Mon.ScreenWatermark;
        if (on && !Visible) Show();
        else if (!on && Visible) Hide();
        if (Visible) Invalidate();
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        var text = $"{Environment.UserName} · {Environment.MachineName} · {DateTime.Now:yyyy-MM-dd HH:mm} · AMACCAO";
        using var font = new Font("Segoe UI", 13);
        using var brush = new SolidBrush(Color.FromArgb(60, Color.DimGray));
        var g = e.Graphics;
        for (var y = 0; y < Height; y += 150)
        {
            for (var x = -120; x < Width; x += 400)
            {
                var state = g.Save();
                g.TranslateTransform(x, y);
                g.RotateTransform(-30);
                g.DrawString(text, font, brush, 0, 0);
                g.Restore(state);
            }
        }
    }

    protected override CreateParams CreateParams
    {
        get
        {
            const int WS_EX_LAYERED = 0x80000, WS_EX_TRANSPARENT = 0x20,
                WS_EX_TOOLWINDOW = 0x80, WS_EX_NOACTIVATE = 0x08000000;
            var cp = base.CreateParams;
            cp.ExStyle |= WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE;
            return cp;
        }
    }
}
