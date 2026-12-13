export type Point = [x:number,y:number,pressure:number,tiltX:number,tiltY:number]
export interface Camera {x:number;y:number;z:number}
export interface Mark {
 kind:string; points:(Point|[number,number])[]; automaticInk?:boolean; width:number; color:string; curve:number; sides:number
}
export interface Page {marks:Mark[]; view:Camera; background:number; spacing?:number; pdf?:string; size?:[number,number]}
export interface Board {version:2;name:string;pages:Page[];index:number}
