using DlpWatchdog;

var builder = Host.CreateApplicationBuilder(args);
builder.Services.AddWindowsService(o => o.ServiceName = "DlpWatchdog");
builder.Services.AddHostedService<Worker>();
builder.Build().Run();
