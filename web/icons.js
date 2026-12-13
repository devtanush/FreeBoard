const art={
 menu:'M4 6h16M4 12h12M4 18h16',pen:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4M4 16l4 4',
 select:'M5 3l15 10-7 1-3 7z',hand:'M7 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7q0 7-7 7-4 0-9-9-1-4 4-1Z',
 erase:'M3 14 14 3l7 7-11 11H7zM8 9l7 7M9 21h12',
 shapes:'M3 11 8 2l5 9zM3 15h7v7H3zM22 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
 clear:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 paper:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
 infinite:'M12 12C3-1-3 22 7 17c4-2 6-9 10-10 10-4 6 18-5 5Z',
 slides:'M3 4h18v13H3zM8 21h8M12 17v4',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',add:'M4 12h16M12 4v16',minus:'M4 12h16',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',fit:'M4 4h16v16H4zM8 12h8m-4-4v8',
 top:'M4 4h16M12 21V8m-6 6 6-6 6 6',last:'M4 20h16M12 3v13m-6-6 6 6 6-6',
 list:'M3 4h13v13H3zM8 21h13V8',save:'M3 3h14l4 4v14H3zM8 3v6h8V3M8 21v-7h8v7'
}
export const icon=k=>art[k]?'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+art[k]+'"/></svg>':''
