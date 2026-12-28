import test from "node:test";
import assert from "node:assert/strict";
import { buildAvailability, intervalsOverlap } from "../lib/server/schedule.ts";

const hours=Object.fromEntries(["monday","tuesday","wednesday","thursday","friday","saturday","sunday"].map(day=>[day,{enabled:true,open:"10:00",close:"20:00"}]));
function settings(overrides={}){return {services:[{id:"hair",name:"Saç",description:"",price:700,active:true,bookable:true,status:"active",sortOrder:1,icon:"scissors",durationMinutes:60,archived:false},{id:"pedicure",name:"Pedikür",description:"",price:900,active:true,bookable:true,status:"active",sortOrder:2,icon:"care",durationMinutes:60,archived:false}],barbers:[{id:"a",name:"A",bookingName:"A",title:"",image:"",imageAlt:"",accent:"#fff",active:true,archived:false,about:{experience:"",specialties:"",services:"",style:"",bio:""},serviceIds:["hair","pedicure"],scheduleMode:"business",workingHours:hours},{id:"b",name:"B",bookingName:"B",title:"",image:"",imageAlt:"",accent:"#fff",active:true,archived:false,about:{experience:"",specialties:"",services:"",style:"",bio:""},serviceIds:["hair","pedicure"],scheduleMode:"business",workingHours:hours}],contact:{phone:"",whatsapp:"",email:"",address:"",mapsUrl:"",instagram:"",showWorkingHours:true},notifications:{emailEnabled:false,recipientEmail:"",customerEmailEnabled:false},bookingPolicy:{minLeadMinutes:30,maxAdvanceDays:90,maxActiveReservationsPerContact:5},workingHours:hours,slotIntervalMinutes:30,closures:[],...overrides};}
const now=new Date("2026-08-08T09:00:00.000Z"); // 12:00 İstanbul

test("interval overlap gerçek zaman aralığını kullanır",()=>{assert.equal(intervalsOverlap("12:00","13:00","12:30","13:30"),true);assert.equal(intervalsOverlap("12:00","13:00","13:00","14:00"),false);});
test("aynı personelin farklı hizmeti mevcut randevuyla çakışır",()=>{const data=buildAvailability(settings(),[{id:"r",barberId:"a",date:"2026-08-09",time:"12:00",endTime:"13:00",durationMinutes:60,status:"confirmed"}],"a","pedicure","2026-08-09",now);assert.equal(data.slots.find(x=>x.time==="12:00")?.status,"booked");assert.equal(data.slots.find(x=>x.time==="12:30")?.status,"booked");assert.equal(data.slots.find(x=>x.time==="13:00")?.status,"available");});
test("başka personelin aynı saati etkilenmez",()=>{const data=buildAvailability(settings(),[{id:"r",barberId:"a",date:"2026-08-09",time:"12:00",endTime:"13:00",durationMinutes:60,status:"confirmed"}],"b","pedicure","2026-08-09",now);assert.equal(data.slots.find(x=>x.time==="12:00")?.status,"available");});
test("iptal edilmiş randevu slotu kapatmaz",()=>{const data=buildAvailability(settings(),[{id:"r",barberId:"a",date:"2026-08-09",time:"12:00",endTime:"13:00",durationMinutes:60,status:"cancelled"}],"a","hair","2026-08-09",now);assert.equal(data.slots.find(x=>x.time==="12:00")?.status,"available");});
test("hizmet kapanış saatine sığmazsa slot kapanır",()=>{const data=buildAvailability(settings(),[],"a","hair","2026-08-09",now);assert.equal(data.slots.find(x=>x.time==="19:30")?.status,"closed");assert.equal(data.slots.find(x=>x.time==="19:00")?.status,"available");});
test("minimum lead time ve geçmiş saat backend müsaitliğinde kapanır",()=>{const data=buildAvailability(settings(),[],"a","hair","2026-08-08",now);assert.equal(data.slots.find(x=>x.time==="11:30")?.status,"closed");assert.equal(data.slots.find(x=>x.time==="12:00")?.status,"closed");assert.equal(data.slots.find(x=>x.time==="12:30")?.status,"available");});
test("maksimum ileri randevu ufku uygulanır",()=>{const data=buildAvailability(settings(),[],"a","hair","2026-11-07",now);assert.equal(data.slots.every(x=>x.status==="closed"),true);});
test("personel kapatması uzun hizmete değerse slot kapanır",()=>{const cfg=settings({closures:[{id:"c",date:"2026-08-09",type:"range",scope:"barber",barberId:"a",slots:[],start:"12:30",end:"13:00",internalNote:"",publicMessage:"",showPublicMessage:false,createdAt:""}]});const data=buildAvailability(cfg,[],"a","hair","2026-08-09",now);assert.equal(data.slots.find(x=>x.time==="12:00")?.status,"closed");assert.equal(data.slots.find(x=>x.time==="13:00")?.status,"available");});

test("eski onay bekleyen kayıtlar müsaitlik hesabında korunur", () => {
  const date = "2026-08-09";
  const existing = [{ id: "legacy", barberId: "a", date, time: "12:00", endTime: "13:00", durationMinutes: 60, status: "pending" }];
  const availability = buildAvailability(settings(), existing, "a", "hair", date, now);
  assert.equal(availability.slots.find((slot) => slot.time === "12:30")?.status, "booked");
});

test("yeniden açma güncel hizmet süresi yerine kayıtlı bitiş saatini kontrol eder", () => {
  const configuration = settings();
  configuration.services[0].durationMinutes = 30;
  const date = "2026-08-09";
  const existing = [{ id: "other", barberId: "a", date, time: "12:30", endTime: "13:00", durationMinutes: 30, status: "confirmed" }];
  const newBooking = buildAvailability(configuration, existing, "a", "hair", date, now);
  const reopening = buildAvailability(configuration, existing, "a", "hair", date, now, { time: "12:00", endTime: "13:00" });
  assert.equal(newBooking.slots.find((slot) => slot.time === "12:00")?.status, "available");
  assert.equal(reopening.slots.find((slot) => slot.time === "12:00")?.status, "booked");
});

test("sadece WhatsApp üzerinden alınan hizmet online müsaitlik göstermez", () => {
  const configuration = settings();
  configuration.services[0].whatsappOnly = true;
  const availability = buildAvailability(configuration, [], "a", "hair", "2026-08-09", now);
  assert.deepEqual(availability.slots, []);
});
