import {strToU8,zipSync} from "fflate";
const esc=(s:string)=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const base="http://schemas.openxmlformats.org/", rel=base+"officeDocument/2006/relationships", sheet=base+"spreadsheetml/2006/main";
const type="application/vnd.openxmlformats-officedocument.";
function link(kind:string,path:string){return '<Relationships xmlns="'+base+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+kind+'" Target="'+path+'"/></Relationships>'}
export function createFile(rows:string[][],title:string,word:boolean){
 const path=word?"word/document.xml":"xl/workbook.xml";
 const files:Record<string,Uint8Array>={};
 function put(k:string,v:string){files[k]=strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+v)}
 put("_rels/.rels",link("officeDocument",path));
 put("[Content_Types].xml",'<Types xmlns="'+base+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/'+path+'" ContentType="'+type+(word?'wordprocessingml.document':'spreadsheetml.sheet')+'.main+xml"/>'+(word?'':'<Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+type+'spreadsheetml.worksheet+xml"/>')+'</Types>');
 if(!word){
 put(path,'<workbook xmlns="'+sheet+'" xmlns:r="'+rel+'"><sheets><sheet name="DVKT" sheetId="1" r:id="rId1"/></sheets></workbook>');
 put("xl/_rels/workbook.xml.rels",link("worksheet","worksheets/sheet1.xml"));
 put("xl/worksheets/sheet1.xml",'<worksheet xmlns="'+sheet+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+[15,65,30,38,35,14,24,46].map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join("")+'</cols><sheetData>'+rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((s,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+esc(s)+'</t></is></c>').join("")+'</row>').join("")+'</sheetData><autoFilter ref="A1:H'+rows.length+'"/></worksheet>');
 }else{
 const widths=[1050,3900,1850,2050,1950,850,1550,2200];
 const para=(s:string,b=false)=>'<w:p><w:pPr><w:spacing w:after="48"/></w:pPr><w:r><w:rPr>'+(b?'<w:b/>':'')+'<w:sz w:val="18"/></w:rPr><w:t>'+esc(s)+'</w:t></w:r></w:p>';
 put(path,'<w:document xmlns:w="'+base+'wordprocessingml/2006/main"><w:body>'+para(title,true)+'<w:tbl><w:tblPr><w:tblBorders>'+["top","left","bottom","right","insideH","insideV"].map(k=>'<w:'+k+' w:val="single" w:sz="4" w:color="BACBD8"/>').join("")+'</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>'+widths.map(w=>'<w:gridCol w:w="'+w+'"/>').join("")+'</w:tblGrid>'+rows.map((r,i)=>'<w:tr>'+(i?'':'<w:trPr><w:tblHeader/></w:trPr>')+r.map((s,j)=>'<w:tc><w:tcPr><w:tcW w:w="'+widths[j]+'" w:type="dxa"/>'+(i?'':'<w:shd w:fill="DBEAF5"/>')+'</w:tcPr>'+para(s,i===0)+'</w:tc>').join("")+'</w:tr>').join("")+'</w:tbl><w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="720" w:left="650" w:right="650" w:bottom="720" w:header="360" w:footer="360" w:gutter="0"/></w:sectPr></w:body></w:document>');
 }
 return zipSync(files,{level:3});
}