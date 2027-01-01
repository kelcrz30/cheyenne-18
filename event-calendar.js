// Build the calendar from the same freshly loaded invitation details.
const icsEscape=v=>String(v??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[,;]/g,'\\$&');
const dt=v=>v.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
export function calendarText(d,uid,now=new Date()){
 const start=new Date(d.date+'T'+d.time+':00'+d.timezone),end=new Date(start.getTime()+Number(d.durationMinutes||180)*60000);
 if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime()))throw Error('Invalid event date.');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Royal Invitation//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+icsEscape(uid),'DTSTAMP:'+dt(now),'DTSTART:'+dt(start),'DTEND:'+dt(end),'SUMMARY:'+icsEscape(d.name+' — '+d.occasion),'LOCATION:'+icsEscape([d.venue,d.address].filter(Boolean).join(', ')),'DESCRIPTION:'+icsEscape(d.title+' — '+d.tagline),'END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
let previous;
export function updateCalendarLink(link,d,uid){
 try{const next=URL.createObjectURL(new Blob([calendarText(d,uid)],{type:'text/calendar;charset=utf-8'}));if(previous)URL.revokeObjectURL(previous);previous=next;link.href=next;link.download='cheyenne-18.ics';}catch{link.href='calendar.ics';}
}
