export type Point = [x:number,y:number,pressure:number,tiltX:number,tiltY:number]
export interface Camera {x:number;y:number;z:number}
export interface StrokeOrShape {
 kind:string; points:(Point|[number,number])[]; automaticInk?:boolean; opacity?:number; width:number; color:string; curve:number; sides:number
}
export interface ImageMark {kind:'Image'; points:[[number,number],[number,number]]; image:{src:string}}
export interface TextMark {kind:'Text'; points:[[number,number],[number,number]]; text:string; lines?:string[]; wrapWidth?:number; size:number; color:string; automaticInk?:boolean}
export type Mark = (StrokeOrShape | ImageMark | TextMark) & {erasures?:{radius:number;points:[number,number][] }[]}
export interface Page {marks:Mark[]; view:Camera; background:number; spacing?:number; pdf?:string; size?:[number,number]}
export interface Board {version:2;name:string;pages:Page[];index:number}
