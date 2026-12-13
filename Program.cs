using System.Diagnostics;
using System.Reflection;
using System.Security.Cryptography;
using System.Net;
var builder = WebApplication.CreateSlimBuilder(args);
builder.Logging.ClearProviders();
builder.WebHost.ConfigureKestrel(k=>k.Listen(IPAddress.Loopback,0));
var app = builder.Build();
var key = Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
var testHandoff=args.Contains("--test-browser-handoff");
var testing=testHandoff||args.Contains("--test-server");
var browserLifetime=new BrowserLifetime();
var chrome=new WindowChrome(key[..12]);
var root = testing ? Directory.CreateTempSubdirectory("BoardTests").FullName : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"FreeBoard");
Directory.CreateDirectory(root);
var backup = Path.Combine(root,"recovery.json");
var gate = new SemaphoreSlim(1);
app.MapGet("/"+key+"/{file?}", (string? file)=>{
    file ??= "index.html";
    var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("FreeBoard.web."+file);
    return stream==null ? Results.NotFound() : Results.Stream(stream,Path.GetExtension(file) switch {
        ".js"=>"text/javascript", ".css"=>"text/css", ".png"=>"image/png", _=>"text/html;charset=utf-8"});
});
app.MapGet("/"+key+"/restore",()=>File.Exists(backup)?Results.File(backup,"application/json"):Results.NoContent());
app.MapPost("/"+key+"/save",async (HttpRequest req)=>{
    if(req.Headers["X-Board"]!="1") return Results.BadRequest();
    await gate.WaitAsync();
    try {
        var temp=backup+".tmp";
        await using(var f=File.Create(temp)) await req.Body.CopyToAsync(f);
        using var check=System.Text.Json.JsonDocument.Parse(await File.ReadAllBytesAsync(temp));
        if(File.Exists(backup)) File.Replace(temp,backup,backup+".previous");
        else File.Move(temp,backup);
        return Results.Ok();
    } finally {gate.Release();}
}).WithMetadata(new Microsoft.AspNetCore.Mvc.RequestSizeLimitAttribute(512L*1024*1024));
app.MapPost("/"+key+"/pdf",Pdf.Import).WithMetadata(new Microsoft.AspNetCore.Mvc.RequestSizeLimitAttribute(128L*1024*1024));
app.MapPost("/"+key+"/session/{id:guid}", (Guid id, bool? closed, HttpRequest req)=>{
    if(req.Headers["X-Board"]!="1")return Results.BadRequest();
    browserLifetime.Update(id,closed==true);
    return Results.NoContent();
});
app.MapGet("/"+key+"/chrome",()=>Results.Json(new {ready=chrome.Ready}));
app.MapPost("/"+key+"/chrome/{command}", (string command,HttpRequest req)=>{
    if(req.Headers["X-Board"]!="1")return Results.BadRequest();
    return chrome.TryCommand(command)?Results.NoContent():Results.NotFound();
});
await app.StartAsync();
var url=app.Urls.Single()+"/"+key+"/";
if(testing){
    Console.WriteLine(url);
    if(testHandoff){
        await browserLifetime.WaitAsync(Task.CompletedTask, app.Lifetime.ApplicationStopping);
        await app.StopAsync();
    }else await app.WaitForShutdownAsync();
    return;
}
var edge=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),@"Microsoft\Edge\Application\msedge.exe");
var start=new ProcessStartInfo(edge){UseShellExecute=false};
start.ArgumentList.Add("--user-data-dir="+Path.Combine(root,"Profile"));
start.ArgumentList.Add("--app="+url+"?window="+chrome.Token);
start.ArgumentList.Add("--disable-background-mode");
start.ArgumentList.Add("--no-first-run");
using var process=Process.Start(start)!;
await browserLifetime.WaitAsync(process.WaitForExitAsync(), app.Lifetime.ApplicationStopping);
await app.StopAsync();
