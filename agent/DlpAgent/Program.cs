using DlpAgent;

var builder = Host.CreateApplicationBuilder(args);

// Chạy được cả như Windows Service (khi cài) lẫn như app console (khi dev).
builder.Services.AddWindowsService(o => o.ServiceName = "DlpAgent");
builder.Services.Configure<AgentOptions>(builder.Configuration.GetSection("Agent"));
builder.Services.AddSingleton<DlpApiClient>();
builder.Services.AddHostedService<Worker>();

builder.Build().Run();
