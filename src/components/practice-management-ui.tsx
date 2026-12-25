"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/icon";

export function PracticeKpis({items}:{items:{label:string;value:number;tone:"blue"|"amber"|"red"}[]}){
  return <div className="practice-kpis">{items.map(item=><div key={item.label} className={`practice-kpi tone-${item.tone}`}><span>{item.label}</span><strong>{item.value.toLocaleString("vi-VN")}</strong></div>)}</div>;
}

export function PracticeListToolbar({title,search,onSearch,placeholder,onCreate,children}:{title:string;search:string;onSearch:(value:string)=>void;placeholder:string;onCreate?:()=>void;children?:ReactNode}){
  return <>
    <div className="panel-title"><h2>{title}</h2></div>
    <div className="practice-list-toolbar">
      <div className="practice-search search-box"><Icon name="search" size={18}/><input aria-label="Tìm hồ sơ hành nghề" placeholder={placeholder} value={search} onChange={e=>onSearch(e.target.value)}/></div>
      {children}
      {onCreate&&<button type="button" className="button primary practice-create" onClick={onCreate}><Icon name="plus" size={18}/> Thêm hồ sơ</button>}
    </div>
  </>;
}

/** Common styles for the two practice management tabs only. */
export function PracticeManagementStyles(){
  return <style>{`
    .workspace-app .practice-management-page,.workspace-app .practice-management-body{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;min-width:0;max-width:100%}
    .workspace-app .practice-management-body>*{min-width:0;max-width:100%}
    .workspace-app .practice-management-page .section-tabs-slot{min-width:0;max-width:100%}
    .workspace-app .practice-management-page .section-tabs a{white-space:normal;line-height:1.35}
    .workspace-app .practice-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;min-width:0}
    .workspace-app .practice-kpi{position:relative;min-width:0;overflow:hidden;background:#fff;border:1px solid #d9e2ee;border-top:4px solid var(--umc-blue-dot,#0e8a6e);border-radius:var(--umc-r,16px);padding:14px 16px;box-shadow:var(--umc-shadow,0 3px 12px #10233a0a);display:grid;gap:5px}
    .workspace-app .practice-kpi.tone-amber{border-top-color:#df962b}
    .workspace-app .practice-kpi.tone-red{border-top-color:#dc5454}
    .workspace-app .practice-kpi span{font-weight:600;color:#64748b;overflow-wrap:anywhere}
    .workspace-app .practice-kpi strong{font-size:26px;line-height:1.15;color:#12324d;font-variant-numeric:tabular-nums}
    .workspace-app .practice-list .practice-list-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px 16px;min-width:0}
    .workspace-app .practice-list-toolbar .practice-search{display:flex;align-items:center;gap:8px;flex:1 1 260px;width:auto;min-width:0;max-width:100%;min-height:42px;height:42px}
    .workspace-app .practice-list-toolbar .practice-search input{width:100%;min-width:0;min-height:0;height:40px;padding:0 4px;background:transparent;border:0;box-shadow:none}
    .workspace-app .practice-list-toolbar .practice-search svg{flex:none}
    .workspace-app .practice-list-toolbar .inline-check{flex:0 1 auto;min-width:0;white-space:normal}
    .workspace-app .practice-list-toolbar .practice-create{flex:0 0 auto;min-height:42px;white-space:normal}
    .workspace-app .practice-list .dt-root{min-width:0;max-width:100%;padding:0 14px 14px}
    .workspace-app .practice-list .table-wrap{max-width:100%;overflow-x:auto}
    .workspace-app .practice-list table.dt-table{width:100%}
    .workspace-app .practice-list table.dt-table td.dt-title{min-width:140px}
    .workspace-app .practice-list table.dt-table td{overflow-wrap:anywhere}
    .workspace-app .practice-list table.dt-table td[data-label="Thao tác"]{min-width:126px}
    .workspace-app .practice-row-actions{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0}
    .workspace-app .practice-row-actions .button{max-width:100%;white-space:normal;text-align:left;min-height:34px;justify-content:flex-start}
    .workspace-app .practice-list .pc-detail{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px 18px;margin:0;padding:6px 4px;min-width:0}
    .workspace-app .practice-list .pc-detail dt{font-size:12px;font-weight:700;color:#64748b;margin-bottom:3px}
    .workspace-app .practice-list .pc-detail dd{margin:0;font-size:13px;overflow-wrap:anywhere}
    .workspace-app .practice-list .tc-name-row{display:grid;gap:5px;min-width:0}
    .workspace-app .practice-list .tc-expand{justify-self:start;display:inline-flex;width:auto;max-width:100%;white-space:normal}
    .workspace-app .practice-management-body .modal-body,.workspace-app .practice-management-body .modal-body :is(fieldset,.form-grid,.form-stack,label,input,select,textarea){min-width:0;max-width:100%}
    .workspace-app .practice-management-body .modal-head h2{overflow-wrap:anywhere}
    @media(max-width:760px){
      .workspace-app .practice-management-page,.workspace-app .practice-management-body{gap:12px}
      .workspace-app .practice-kpis{gap:8px}
      .workspace-app .practice-kpi{padding:10px 9px;gap:4px}
      .workspace-app .practice-kpi span{font-size:11px;line-height:1.3}
      .workspace-app .practice-kpi strong{font-size:22px}
      .workspace-app .practice-list .practice-list-toolbar{display:grid;grid-template-columns:minmax(0,1fr);padding:12px}
      .workspace-app .practice-list-toolbar .practice-search{width:100%;height:44px}
      .workspace-app .practice-list-toolbar .practice-search input{font-size:16px;height:42px;min-height:0}
      .workspace-app .practice-list-toolbar .practice-create{width:100%;justify-content:center}
      .workspace-app .practice-list .dt-root{padding:0 10px 12px}
      .workspace-app .practice-list .table-wrap{overflow:visible!important}
      .workspace-app .practice-list table.dt-table{display:block!important;min-width:0!important;width:100%!important}
      .workspace-app .practice-list table.dt-table thead{display:none!important}
      .workspace-app .practice-list table.dt-table tbody{display:grid!important;grid-template-columns:minmax(0,1fr);gap:12px}
      .workspace-app .practice-list table.dt-table tbody tr{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:0;padding:12px;border:1px solid #dce5ee;border-radius:14px;background:#fff;box-shadow:0 3px 12px #10233a0a;min-width:0}
      .workspace-app .practice-list table.dt-table tbody td{display:grid!important;grid-template-columns:minmax(88px,34%) minmax(0,1fr)!important;gap:8px;align-items:start;min-width:0!important;width:100%!important;padding:9px 0!important;border:0!important;border-bottom:1px solid #edf1f5!important;white-space:normal!important;overflow-wrap:anywhere;text-align:left}
      .workspace-app .practice-list table.dt-table tbody td:last-child{border-bottom:0!important}
      .workspace-app .practice-list table.dt-table tbody td[data-label]::before{content:attr(data-label);font-size:12px;font-weight:700;color:#64748b}
      .workspace-app .practice-list table.dt-table tbody td[data-stt-span]{display:block!important;grid-template-columns:none!important;padding:4px 0!important}
      .workspace-app .practice-list table.dt-table tbody td[data-label="Thao tác"]{display:block!important}
      .workspace-app .practice-list table.dt-table tbody td[data-label="Thao tác"]::before{display:block;margin-bottom:6px}
      .workspace-app .practice-list .practice-row-actions .button{min-height:42px}
      .workspace-app .practice-list .pc-detail{grid-template-columns:minmax(0,1fr)}
      .workspace-app .practice-management-body .modal-body .form-grid{grid-template-columns:minmax(0,1fr)!important}
      .workspace-app .practice-management-body .modal-body .form-grid .span-2{grid-column:1/-1}
      .workspace-app .practice-management-body .modal-body :is(input,select,textarea){font-size:16px}
      .workspace-app .practice-management-body .modal-body .table-wrap{overflow-x:auto;max-width:100%}
    }
  `}</style>;
}
