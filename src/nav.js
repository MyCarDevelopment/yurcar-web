const paths={
  "home": "M2 10L10.8 3.4Q12 2.5 13.2 3.4L22 10 M4 9V19Q4 21 6 21H18Q20 21 20 19V9 M8 17V15L9.5 12H14.5L16 15V17Z M8 18V17M16 18V17",
  "sos": "M10.2 4.5Q12 1.4 13.8 4.5L21.6 18Q23 21 19.8 21H4.2Q1 21 2.4 18Z M12 9V13.4 M12 17V17.25",
  "services": "M4 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18V9Q2 7 4 7Z M8 7V5Q8 3 10 3H14Q16 3 16 5V7 M2 11L10 13 M22 11L14 13 M10 12H14V15H10Z",
  "map": "M9 5L2.5 7.5V21L9 18.5L15 21L21.5 18.5V13 M9 10V18.5 M15 17V21 M20 7C20 10.3 15 14.2 15 14.2C15 14.2 10 10.3 10 7A5 5 0 1 1 20 7Z M15 6.8V7.2",
  "profile": "M16.2 6.9A4.2 4.2 0 1 1 7.8 6.9A4.2 4.2 0 1 1 16.2 6.9Z M4 19C4 12.2 20 12.2 20 19Q20 21 18 21H6Q4 21 4 19Z",
  "requests": "M8 4H6Q4 4 4 6V20Q4 22 6 22H18Q20 22 20 20V6Q20 4 18 4H16 M8 3Q8 2 9 2H15Q16 2 16 3V6H8Z M8 11H16 M8 16H13"
};
export function icon(id,fallback){
 const d=paths[({settings:'profile',company:'services'})[id]||id];
 return d?'<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>':fallback;
}