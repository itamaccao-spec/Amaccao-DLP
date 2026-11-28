namespace DlpAgent;

// Giải mã productState của AntiVirusProduct (root\SecurityCenter2).
// shortcut: cách giải mã này là best-effort theo tài liệu cộng đồng; nghiệm thu lại với đúng
// hãng AV của công ty ở bước 13 (pilot).
public static class AvRules
{
    // productState dạng 0xAABBCC; byte giữa BB = 0x10/0x11 nghĩa là đang bật bảo vệ thời gian thực.
    public static bool LooksEnabled(int productState)
    {
        int bb = (productState >> 8) & 0xFF;
        return bb == 0x10 || bb == 0x11;
    }

#if DEBUG
    public static void SelfCheck()
    {
        System.Diagnostics.Debug.Assert(LooksEnabled(0x041000));  // bật, cập nhật
        System.Diagnostics.Debug.Assert(LooksEnabled(0x041100));  // bật, chữ ký cũ
        System.Diagnostics.Debug.Assert(!LooksEnabled(0x040000)); // tắt
    }
#endif
}
