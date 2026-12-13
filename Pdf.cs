using System.Diagnostics;
using System.Reflection;
static class Pdf
{
    public static async Task<IResult> Import(HttpRequest req)
    {
        if(req.Headers["X-Board"]!="1") return Results.BadRequest();
        var dir=Directory.CreateTempSubdirectory("FreeBoard-").FullName;
        try {
            await using(var f=File.Create(Path.Combine(dir,"input.pdf")))
                await req.Body.CopyToAsync(f);
            var info=new ProcessStartInfo(Path.Combine(Environment.SystemDirectory,@"WindowsPowerShell\v1.0\powershell.exe")){
                UseShellExecute=false,CreateNoWindow=true,WorkingDirectory=dir
            };
            using var script=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("FreeBoard.convert.ps1")!);
            info.ArgumentList.Add("-NoProfile");
            info.ArgumentList.Add("-NonInteractive");
            info.ArgumentList.Add("-Command");
            info.ArgumentList.Add(await script.ReadToEndAsync());
            using var worker=Process.Start(info)!;
            using var timeout=CancellationTokenSource.CreateLinkedTokenSource(req.HttpContext.RequestAborted);
            timeout.CancelAfter(TimeSpan.FromMinutes(3));
            try {await worker.WaitForExitAsync(timeout.Token);}
            catch(OperationCanceledException){worker.Kill(true);await worker.WaitForExitAsync();return Results.BadRequest();}
            var files=Directory.GetFiles(dir,"*.png").Order().ToArray();
            if(worker.ExitCode!=0||files.Length==0)return Results.BadRequest();
            return Results.Json(files.Select(path=>"data:image/png;base64,"+Convert.ToBase64String(File.ReadAllBytes(path))).ToArray());
        }finally{Directory.Delete(dir,true);}
    }
}
