# DlpAgent — agent giám sát máy nhân viên (bước 2: khung)

Viết bằng C# .NET 8. Hai service:

- **DlpAgent**: enroll (đăng ký máy, nhận khoá), heartbeat mỗi phút, lưu danh tính ở `C:\ProgramData\AmaccaoDlp\agent.json`. Mất mạng vẫn chạy, tự thử lại.
- **DlpWatchdog**: bật lại DlpAgent nếu bị dừng (chỉ có tác dụng khi đã cài làm service).

> Bước 2 mới làm khung kết nối server. Các guard (USB, app, in, web, SMTP) là các bước sau.

## Chạy thử khi dev (không cần cài service)

Cần server API chạy ở `http://localhost:4100` (`npm run dev` ở gốc repo).

```powershell
cd agent/DlpAgent
dotnet run
```

Agent sẽ enroll rồi heartbeat; mở web quản trị (http://localhost:5173, tab Máy tính) thấy máy hiện **Online**. Dừng bằng `Ctrl + C`.

Xoá danh tính để enroll lại từ đầu: xoá file `C:\ProgramData\AmaccaoDlp\agent.json`.

## Đóng gói bản deploy (self-contained, không cần runtime trên máy đích)

```powershell
dotnet publish agent/DlpAgent/DlpAgent.csproj -c Release -r win-x64 --self-contained -o publish/agent
dotnet publish agent/DlpWatchdog/DlpWatchdog.csproj -c Release -r win-x64 --self-contained -o publish/watchdog
```

## Cài làm Windows Service (chạy PowerShell quyền Admin)

```powershell
sc.exe create DlpAgent    binPath= "C:\path\publish\agent\DlpAgent.exe"       start= auto
sc.exe create DlpWatchdog binPath= "C:\path\publish\watchdog\DlpWatchdog.exe" start= auto
sc.exe failure DlpAgent reset= 0 actions= restart/5000/restart/5000/restart/5000
sc.exe start DlpAgent
sc.exe start DlpWatchdog
```

Cấu hình server/secret: sửa `appsettings.json` cạnh file `.exe`. Bản MSI chính thức (bước 12) sẽ tự ghi các giá trị này.
