// Small two-page PDF built without external downloads.
export function fixture(){
 let s='%PDF-1.4\n',offsets=[0]
 const path='20 30 120 100 re S\n'
 for(const item of ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',...['240 300','300 240'].map(size=>'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+size+'] /Resources << >> /Contents 5 0 R >>'),'<< /Length '+path.length+' >>\nstream\n'+path+'endstream']){
  offsets.push(s.length);s+=(offsets.length-1)+' 0 obj\n'+item+'\nendobj\n'
 }
 const pos=s.length
 s+='xref\n0 6\n0000000000 65535 f \n'
 for(const off of offsets.slice(1))s+=String(off).padStart(10,'0')+' 00000 n \n'
 return s+'trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n'+pos+'\n%%EOF\n'
}
