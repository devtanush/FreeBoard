$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Data.Pdf.PdfDocument,Windows.Data.Pdf,ContentType=WindowsRuntime]
$null=[Windows.Storage.Streams.InMemoryRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null=[Windows.Data.Pdf.PdfPageRenderOptions,Windows.Data.Pdf,ContentType=WindowsRuntime]
$asTask=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Wait-Operation($op,$type){
 $task=$asTask.MakeGenericMethod($type).Invoke($null,@($op))
 $task.GetAwaiter().GetResult()
}
$inputStream=[IO.File]::OpenRead((Resolve-Path 'input.pdf').Path)
$file=[IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($inputStream)
$pdf=Wait-Operation ([Windows.Data.Pdf.PdfDocument]::LoadFromStreamAsync($file)) ([Windows.Data.Pdf.PdfDocument])
$total=0
for($i=0;$i -lt $pdf.PageCount;$i++){
 $page=$pdf.GetPage($i)
 $stream=New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
 $options=New-Object Windows.Data.Pdf.PdfPageRenderOptions
 $scale=[Math]::Min(2.0,3000.0/[Math]::Max($page.Size.Width,$page.Size.Height))
 $options.DestinationWidth=[uint32]($page.Size.Width*$scale)
 $options.DestinationHeight=[uint32]($page.Size.Height*$scale)
 $action=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' } | Select-Object -First 1
 $task=$action.Invoke($null,@($page.RenderToStreamAsync($stream,$options)))
 $task.Wait()
 $total+=$stream.Size
 if($total -gt 240MB){throw 'Rendered PDF too large'}
 $stream.Seek(0)
 $f=[IO.File]::Create((Join-Path $PWD ('{0:D6}.png' -f $i)))
 try{[IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream).CopyTo($f)}
 finally{$f.Dispose();$stream.Dispose();$page.Dispose()}
}
