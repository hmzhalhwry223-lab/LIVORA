import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { supabase } from "./lib/supabase";
import {
  ArrowLeft, ArrowRight, Captions, Copy, Crop, Film, Layers, Music2, Pause, Play, Plus,
  Scissors, SlidersHorizontal, Sparkles, Split, Trash2, Type, Volume2, Mic,
  MoveUp, MoveDown, Save, ImagePlus
} from "lucide-react";

type Clip = { id: string; file: File; url: string; name: string; duration: number; start: number; end: number; speed: number };
type Tool = "audio" | "text" | "overlay" | "filter" | "adjust" | "ratio";
type Props = { onClose: () => void; onUseAsStory?: (file: File) => void };

const uid = () => Math.random().toString(36).slice(2, 10);
const tools: { id: Tool; label: string; icon: typeof Music2 }[] = [
  { id: "audio", label: "مقطع صوتي", icon: Music2 }, { id: "text", label: "نصوص", icon: Type },
  { id: "overlay", label: "تراكب", icon: Layers }, { id: "filter", label: "فلترة", icon: Sparkles },
  { id: "adjust", label: "تعديل", icon: SlidersHorizontal }, { id: "ratio", label: "النسبة", icon: Crop }
];

export default function VideoEditor({ onClose, onUseAsStory }: Props) {
  const [clips, setClips] = useState<Clip[]>([]);
  const [selected, setSelected] = useState("");
  const [tool, setTool] = useState<Tool | null>(null);
  const [playing, setPlaying] = useState(false);
  const [text, setText] = useState("");
  const [fontSize, setFontSize] = useState(34);
  const [textColor, setTextColor] = useState("#ffffff");
  const [textBg, setTextBg] = useState(false);
  const [textX, setTextX] = useState(50);
  const [textY, setTextY] = useState(50);
  const dragText = useRef<{pointerId:number; startX:number; startY:number; originX:number; originY:number} | null>(null);
  const [filter, setFilter] = useState("none");
  const [filterStrength, setFilterStrength] = useState(70);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [ratio, setRatio] = useState("9:16");
  const [background, setBackground] = useState("blur");
  const [audioUrl, setAudioUrl] = useState("");
  const [audioVolume, setAudioVolume] = useState(80);
  const [videoMuted, setVideoMuted] = useState(false);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [overlayUrl, setOverlayUrl] = useState("");
  const [overlayOpacity, setOverlayOpacity] = useState(75);
  const [exporting, setExporting] = useState(false);
  const [exportUrl, setExportUrl] = useState("");
  const [exportFile, setExportFile] = useState<File | null>(null);
  const [exportFileName, setExportFileName] = useState("LIVORA-video.webm");
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [downloadStatus, setDownloadStatus] = useState<"idle"|"uploading"|"starting"|"done"|"error">("idle");
  const [recording, setRecording] = useState(false);
  const [voiceUrl, setVoiceUrl] = useState("");
  const [toast, setToast] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const voiceRecorder = useRef<MediaRecorder | null>(null);
  const voiceChunks = useRef<Blob[]>([]);
  const selectedClip = clips.find(c => c.id === selected) || clips[0];
  const totalDuration = useMemo(() => clips.reduce((n,c) => n + Math.max(0,c.end-c.start)/c.speed,0),[clips]);

  useEffect(() => () => { clips.forEach(c=>URL.revokeObjectURL(c.url)); if(audioUrl)URL.revokeObjectURL(audioUrl); if(overlayUrl)URL.revokeObjectURL(overlayUrl); if(voiceUrl)URL.revokeObjectURL(voiceUrl); },[]);
  useEffect(() => () => { if(exportUrl) URL.revokeObjectURL(exportUrl); },[exportUrl]);
  useEffect(() => { if(audioRef.current) audioRef.current.volume=audioVolume/100; },[audioVolume,audioUrl]);
  useEffect(() => { if(videoRef.current) videoRef.current.playbackRate=selectedClip?.speed || 1; },[selectedClip?.id,selectedClip?.speed]);
  const notify=(message:string)=>{setToast(message);window.setTimeout(()=>setToast(""),2600);};
  const formatTime=(seconds:number)=>{const safe=Math.max(0,seconds||0);return `${Math.floor(safe/60)}:${String(Math.floor(safe%60)).padStart(2,"0")}`;};
  const startTextDrag=(e:PointerEvent<HTMLDivElement>)=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);dragText.current={pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,originX:textX,originY:textY};};
  const moveTextDrag=(e:React.PointerEvent<HTMLDivElement>)=>{const drag=dragText.current;if(!drag||drag.pointerId!==e.pointerId)return;const bounds=e.currentTarget.parentElement?.getBoundingClientRect();if(!bounds)return;setTextX(Math.max(5,Math.min(95,drag.originX+(e.clientX-drag.startX)/bounds.width*100)));setTextY(Math.max(5,Math.min(95,drag.originY+(e.clientY-drag.startY)/bounds.height*100)));};
  const endTextDrag=(e:React.PointerEvent<HTMLDivElement>)=>{if(dragText.current?.pointerId===e.pointerId)dragText.current=null;};
  const setTrimPoint=(point:"start"|"end")=>{if(!selectedClip||!videoRef.current)return;const time=videoRef.current.currentTime;if(point==="start")updateClip(selectedClip.id,{start:Math.min(time,Math.max(0,selectedClip.end-.1))});else updateClip(selectedClip.id,{end:Math.max(selectedClip.start+.1,Math.min(time,selectedClip.duration))});};
  const previewTrim=()=>{if(!selectedClip||!videoRef.current)return;videoRef.current.currentTime=selectedClip.start;void videoRef.current.play();};
  const addFiles=(files:FileList|null)=>{
    if(!files)return;
    const incoming=Array.from(files).filter(f=>f.type.startsWith("video/")||f.type.startsWith("image/"));
    const next=incoming.map(file=>({id:uid(),file,url:URL.createObjectURL(file),name:file.name,duration:0,start:0,end:0,speed:1}));
    setClips(old=>[...old,...next]); if(!selected&&next[0])setSelected(next[0].id);
  };
  const updateClip=(id:string,patch:Partial<Clip>)=>setClips(old=>old.map(c=>c.id===id?{...c,...patch}:c));
  const removeClip=(id:string)=>{setClips(old=>{const item=old.find(c=>c.id===id);if(item)URL.revokeObjectURL(item.url);const rest=old.filter(c=>c.id!==id);if(selected===id)setSelected(rest[0]?.id||"");return rest;});};
  const moveClip=(id:string,delta:number)=>setClips(old=>{const i=old.findIndex(c=>c.id===id),j=i+delta;if(i<0||j<0||j>=old.length)return old;const a=[...old];[a[i],a[j]]=[a[j],a[i]];return a;});
  const splitClip=()=>{if(!selectedClip||!selectedClip.duration){notify("انتظر تحميل مدة المقطع أولاً");return;}const mid=(selectedClip.start+selectedClip.end)/2;updateClip(selectedClip.id,{end:mid});const clone={...selectedClip,id:uid(),start:mid};setClips(old=>{const i=old.findIndex(c=>c.id===selected);const a=[...old];a.splice(i+1,0,clone);return a;});};
  const duplicateClip=()=>{if(!selectedClip)return;const clone={...selectedClip,id:uid()};setClips(old=>{const i=old.findIndex(c=>c.id===selected);const a=[...old];a.splice(i+1,0,clone);return a;});setSelected(clone.id);};
  const startVoice=async()=>{try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});const recorder=new MediaRecorder(stream);voiceChunks.current=[];recorder.ondataavailable=e=>{if(e.data.size)voiceChunks.current.push(e.data);};recorder.onstop=()=>{const blob=new Blob(voiceChunks.current,{type:recorder.mimeType||"audio/webm"});setVoiceUrl(URL.createObjectURL(blob));stream.getTracks().forEach(t=>t.stop());setRecording(false);};voiceRecorder.current=recorder;recorder.start();setRecording(true);}catch{notify("تعذر الوصول إلى الميكروفون. تحقق من الإذن.");}};
  const stopVoice=()=>voiceRecorder.current?.stop();
  const saveProject=()=>{try{localStorage.setItem("livora-video-project",JSON.stringify({name:"مشروع LIVORA",clipNames:clips.map(c=>c.name),text,ratio,filter,brightness,contrast,saturation}));notify("تم حفظ إعدادات المشروع على هذا الجهاز");}catch{notify("تعذر حفظ المشروع");}};
  const downloadExport=async()=>{
    if(!exportFile||!exportUrl){notify("صدّر الفيديو أولاً، ثم حاول حفظه.");return;}
    if(downloadStatus==="uploading"||downloadStatus==="starting")return;
    if(exportFile.size>50*1024*1024){notify("حجم الفيديو أكبر من 50 ميغابايت؛ قلّل مدة الفيديو أو جودته.");return;}
    setDownloadProgress(0);setDownloadStatus("uploading");
    try{
      const {data:{session},error:sessionError}=await supabase.auth.getSession();
      if(sessionError||!session?.user)throw new Error("سجّل الدخول إلى LIVORA أولاً حتى نحفظ الفيديو مؤقتاً.");
      const filePath=`${session.user.id}/video-exports/${crypto.randomUUID()}-${exportFileName}`;
      const encodedPath=filePath.split("/").map(encodeURIComponent).join("/");
      const uploadUrl=`${supabase.supabaseUrl}/storage/v1/object/livora-post-media/${encodedPath}`;
      await new Promise<void>((resolve,reject)=>{
        const xhr=new XMLHttpRequest();
        xhr.open("POST",uploadUrl);
        xhr.setRequestHeader("Authorization",`Bearer ${session.access_token}`);
        xhr.setRequestHeader("apikey",supabase.supabaseKey);
        xhr.setRequestHeader("Content-Type",exportFile.type||"application/octet-stream");
        xhr.setRequestHeader("x-upsert","false");
        xhr.upload.onprogress=e=>{if(e.lengthComputable)setDownloadProgress(Math.min(99,Math.round(e.loaded/e.total*100)));};
        xhr.onload=()=>{if(xhr.status>=200&&xhr.status<300)resolve();else{let message="فشل رفع الفيديو للتنزيل";try{message=JSON.parse(xhr.responseText)?.message||message;}catch{}reject(new Error(message));}};
        xhr.onerror=()=>reject(new Error("انقطع الاتصال أثناء رفع الفيديو"));
        xhr.onabort=()=>reject(new Error("تم إلغاء رفع الفيديو"));
        xhr.send(exportFile);
      });
      setDownloadProgress(100);setDownloadStatus("starting");
      const {data}=supabase.storage.from("livora-post-media").getPublicUrl(filePath);
      const downloadUrl=`${data.publicUrl}?download=${encodeURIComponent(exportFileName)}`;
      const link=document.createElement("a");link.href=downloadUrl;link.rel="noopener";link.style.display="none";
      document.body.appendChild(link);link.click();link.remove();
      setDownloadStatus("done");
      notify("بدأ تنزيل الفيديو داخل Pi Browser. تابع التنزيل من إشعارات الجهاز.");
      window.setTimeout(()=>{void supabase.storage.from("livora-post-media").remove([filePath]);},30*60*1000);
    }catch(error){
      setDownloadStatus("error");
      const message=error instanceof Error?error.message:"";
      notify(message? `تعذر حفظ الفيديو: ${message}`:"تعذر حفظ الفيديو. تحقق من اتصال الإنترنت وحاول مجدداً.");
    }
  };
  const exportPreview=async(sendToStory=false)=>{
    if(!selectedClip||!videoRef.current){notify("أضف مقطع فيديو أولاً");return;}
    if(!selectedClip.file.type.startsWith("video/")){notify("التصدير التجريبي يحتاج مقطع فيديو");return;}
    const video=videoRef.current;
    if(!("captureStream" in HTMLCanvasElement.prototype)||typeof MediaRecorder==="undefined"){notify("التصدير غير مدعوم في هذا المتصفح");return;}
    setExporting(true);
    try{
      const canvas=document.createElement("canvas");canvas.width=720;canvas.height=ratio==="16:9"?405:ratio==="1:1"?720:ratio==="4:5"?900:1280;
      const ctx=canvas.getContext("2d",{alpha:false,desynchronized:true});if(!ctx)throw new Error("canvas");
      const canvasStream=canvas.captureStream(24);
      // Include the source video's audio tracks; canvas.captureStream() contains video only.
      const sourceVideo=video as HTMLVideoElement & {captureStream?:()=>MediaStream;mozCaptureStream?:()=>MediaStream};
      const mediaStream=sourceVideo.captureStream?.()||sourceVideo.mozCaptureStream?.();
      const canvasVideoTrack=canvasStream.getVideoTracks()[0];if(canvasVideoTrack)canvasVideoTrack.contentHint="motion";const stream=new MediaStream([...canvasStream.getVideoTracks(),...(mediaStream?.getAudioTracks()||[])]);
      if(!stream.getAudioTracks().length)notify("تنبيه: لم يتم العثور على مسار صوتي في الفيديو الأصلي.");
      const supportedMime=["video/mp4;codecs=avc1.42E01E,mp4a.40.2","video/mp4","video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(type=>MediaRecorder.isTypeSupported(type));
      const recorderOptions:MediaRecorderOptions={videoBitsPerSecond:2500000,audioBitsPerSecond:128000};if(supportedMime)recorderOptions.mimeType=supportedMime;const recorder=new MediaRecorder(stream,recorderOptions);const chunks:Blob[]=[];
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      const done=new Promise<Blob>(resolve=>recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType||"video/webm"})));
      const draw=()=>{if(video.ended||video.paused)return;ctx.fillStyle="#050708";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.filter=`brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;const scale=Math.max(canvas.width/video.videoWidth,canvas.height/video.videoHeight);const w=video.videoWidth*scale,h=video.videoHeight*scale;ctx.drawImage(video,(canvas.width-w)/2,(canvas.height-h)/2,w,h);ctx.filter="none";if(text){ctx.font=`bold ${fontSize}px sans-serif`;ctx.textAlign="center";ctx.fillStyle=textColor;if(textBg){ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillRect(40,canvas.height*.78,canvas.width-80,70);ctx.fillStyle=textColor;}ctx.fillText(text,canvas.width/2,canvas.height*.83,canvas.width-90);}requestAnimationFrame(draw);};
      video.currentTime=selectedClip.start;await new Promise<void>(resolve=>{video.onseeked=()=>resolve();});recorder.start(1000);await video.play();draw();await new Promise<void>(resolve=>{video.onended=()=>resolve();});recorder.stop();const blob=await done;stream.getTracks().forEach(track=>track.stop());canvasStream.getTracks().forEach(track=>track.stop());mediaStream?.getTracks().forEach(track=>track.stop());const mime=blob.type||recorder.mimeType||"video/webm";const extension=mime.includes("mp4")?"mp4":"webm";const fileName=`LIVORA-video.${extension}`;const exportedFile=new File([blob],fileName,{type:mime});if(sendToStory&&onUseAsStory){onUseAsStory(exportedFile);notify("تم تجهيز الفيديو لإضافته إلى قصتك.");}else{setExportFileName(fileName);setExportFile(exportedFile);setExportUrl(old=>{if(old)URL.revokeObjectURL(old);return URL.createObjectURL(blob);});notify("تم تجهيز الفيديو. اضغط تنزيل الفيديو ثم اختر حفظ في الملفات.");}video.pause();setPlaying(false);
    }catch{notify("تعذر تصدير المعاينة على هذا الجهاز");}finally{setExporting(false);}
  };
  const filterCss=filter==="mono"?`grayscale(${filterStrength/100})`:filter==="warm"?`sepia(${filterStrength/100})`:filter==="vivid"?`saturate(${1+filterStrength/100})`:filter==="cinema"?`contrast(${1+filterStrength/500}) saturate(.85)`:"none";
  return <div className="ve-shell" dir="rtl">
    <header className="ve-header"><button onClick={onClose}><ArrowRight size={21}/></button><div><b>محرر فيديو LIVORA</b><small>استوديو صناعة الفيديو</small></div><button onClick={saveProject} title="حفظ المشروع"><Save size={19}/></button></header>
    <div className="ve-preview-wrap"><div className="ve-preview" style={{background:background==="white"?"#fff":background==="black"?"#000":"#101713",aspectRatio:ratio==="9:16"?"9 / 16":ratio==="1:1"?"1 / 1":ratio==="4:5"?"4 / 5":"16 / 9"}}>
      {selectedClip?.file.type.startsWith("video/")?<video ref={videoRef} src={selectedClip.url} muted={videoMuted} playsInline controls={false} onLoadedMetadata={e=>{const d=e.currentTarget.duration;updateClip(selectedClip.id,{duration:d,end:selectedClip.end||d});}} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} style={{filter:`${filterCss} brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`}}/>:selectedClip?<img src={selectedClip.url} alt="" />:<div className="ve-empty"><Film size={42}/><b>ابدأ مشروعك</b><span>أضف فيديو أو صوراً من جهازك</span><label className="ve-add-main"><Plus/> إضافة مقاطع<input type="file" accept="video/*,image/*" multiple onChange={e=>addFiles(e.target.files)}/></label></div>}
      {text&&<div className="ve-text-overlay" onPointerDown={startTextDrag} onPointerMove={moveTextDrag} onPointerUp={endTextDrag} onPointerCancel={endTextDrag} style={{left:`${textX}%`,top:`${textY}%`,transform:"translate(-50%,-50%)",touchAction:"none",cursor:"move",userSelect:"none",color:textColor,fontSize:fontSize,background:textBg?"rgba(0,0,0,.55)":"transparent"}}>{text}</div>}
      {overlayUrl&&<img className="ve-overlay-image" src={overlayUrl} style={{opacity:overlayOpacity/100}} alt=""/>}
    </div></div>
    <div className="ve-transport"><button onClick={()=>{if(videoRef.current){if(playing)videoRef.current.pause();else void videoRef.current.play();}}}>{playing?<Pause/>:<Play/>}</button><span>{selectedClip?selectedClip.name:"لا يوجد مقطع محدد"}</span><span>{totalDuration.toFixed(1)} ث</span><button onClick={splitClip}><Split/></button><button onClick={duplicateClip}><Copy/></button><button onClick={()=>selectedClip&&removeClip(selectedClip.id)}><Trash2/></button></div>
    <section className="ve-timeline"><div className="ve-timeline-head"><b>الخط الزمني</b><label><Plus size={17}/> إضافة<input type="file" accept="video/*,image/*" multiple onChange={e=>addFiles(e.target.files)}/></label></div><div className="ve-track">{clips.map((clip,i)=><button key={clip.id} className={selected===clip.id?"selected":""} onClick={()=>setSelected(clip.id)}><span>{i+1}</span><b>{clip.name}</b><small>{clip.duration?clip.duration.toFixed(1)+"ث":"تحميل..."}</small></button>)}</div>{selectedClip&&<div className="ve-clip-tools"><div className="ve-trim-card"><b>قص بداية المقطع</b><strong>{formatTime(selectedClip.start)}</strong><input aria-label="قص بداية المقطع" type="range" min="0" max={Math.max(.1,(selectedClip.end||selectedClip.duration)-.1)} step=".1" value={Math.min(selectedClip.start,Math.max(0,(selectedClip.end||selectedClip.duration)-.1))} onChange={e=>updateClip(selectedClip.id,{start:Number(e.target.value)})}/><button onClick={()=>setTrimPoint("start")}>تعيين البداية من موضع الفيديو</button></div><div className="ve-trim-card"><b>قص نهاية المقطع</b><strong>{formatTime(selectedClip.end||selectedClip.duration)}</strong><input aria-label="قص نهاية المقطع" type="range" min={Math.min(selectedClip.start+.1,selectedClip.duration||.1)} max={Math.max(selectedClip.duration,.1)} step=".1" value={selectedClip.end||selectedClip.duration||.1} onChange={e=>updateClip(selectedClip.id,{end:Number(e.target.value)})}/><button onClick={()=>setTrimPoint("end")}>تعيين النهاية من موضع الفيديو</button></div><div className="ve-trim-summary"><span>المدة الأصلية: {formatTime(selectedClip.duration)}</span><span>المدة بعد القص: {formatTime(Math.max(0,(selectedClip.end||selectedClip.duration)-selectedClip.start))}</span><button onClick={previewTrim}><Play size={15}/> معاينة الجزء المحدد</button></div><div className="ve-clip-actions"><button onClick={()=>moveClip(selectedClip.id,-1)}><MoveUp/> للأعلى</button><button onClick={()=>moveClip(selectedClip.id,1)}><MoveDown/> للأسفل</button><button onClick={splitClip}><Scissors/> تقسيم إلى مقطعين</button><button onClick={duplicateClip}><Copy/> تكرار</button></div></div>}</section>
    <nav className="ve-tool-dock">{tools.map(item=>{const Icon=item.icon;return <button key={item.id} className={tool===item.id?"active":""} onClick={()=>setTool(current=>current===item.id?null:item.id)}><Icon/><span>{item.label}</span></button>;})}</nav>
    {tool && <section className="ve-panel">
      {tool==="audio"&&<><h3><Music2/> الصوت والموسيقى</h3><div className="ve-actions"><label>إضافة ملف صوتي<input type="file" accept="audio/*" onChange={e=>{const f=e.target.files?.[0];if(f){setAudioUrl(URL.createObjectURL(f));}}}/></label><button onClick={recording?stopVoice:startVoice}><Mic/>{recording?"إيقاف التسجيل":"تسجيل تعليق صوتي"}</button><button onClick={()=>setVideoMuted(v=>!v)}><Volume2/>{videoMuted?"تشغيل صوت الفيديو":"كتم صوت الفيديو"}</button></div>{audioUrl&&<audio ref={audioRef} src={audioUrl} controls/>}{voiceUrl&&<audio src={voiceUrl} controls/>}<label>مستوى الصوت<input type="range" min="0" max="100" value={audioVolume} onChange={e=>setAudioVolume(Number(e.target.value))}/></label><label>تلاشي الدخول<input type="range" min="0" max="10" value={fadeIn} onChange={e=>setFadeIn(Number(e.target.value))}/></label><label>تلاشي الخروج<input type="range" min="0" max="10" value={fadeOut} onChange={e=>setFadeOut(Number(e.target.value))}/></label><small>المكتبة المقترحة ومزامنة الإيقاع ستحتاج ربط مصدر موسيقى مرخّص.</small></>}
      {tool==="text"&&<><h3><Type/> النصوص والترجمة</h3><input value={text} onChange={e=>setText(e.target.value)} placeholder="اكتب النص هنا"/><label>حجم النص — اسحب النص داخل الفيديو لتحريكه<input type="range" min="14" max="100" value={fontSize} onChange={e=>setFontSize(Number(e.target.value))}/></label><div className="ve-actions"><button onClick={()=>{setTextX(50);setTextY(50);}}>إرجاع النص للوسط</button><span className="ve-position-hint">اسحب النص بإصبعك لتغيير مكانه</span></div><div className="ve-actions">{["#ffffff","#44dfa0","#ffd166","#ff6b6b","#69b7ff"].map(c=><button key={c} style={{background:c,color:"#111"}} onClick={()=>setTextColor(c)}>{c}</button>)}<button onClick={()=>setTextBg(v=>!v)}>خلفية النص</button></div><button onClick={()=>notify("الترجمة التلقائية تحتاج خدمة تحويل كلام إلى نص.")}><Captions/> ترجمة تلقائية</button><small>الخط واللون والحجم والخلفية تعمل في المعاينة والتصدير التجريبي؛ الحركات والقوالب المتقدمة مرحلة لاحقة.</small></>}
      {tool==="overlay"&&<><h3><Layers/> التراكب</h3><label><ImagePlus/> إضافة صورة فوق الفيديو<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f){setOverlayUrl(URL.createObjectURL(f));}}}/></label><label>الشفافية<input type="range" min="0" max="100" value={overlayOpacity} onChange={e=>setOverlayOpacity(Number(e.target.value))}/></label><small>تحريك وتدوير التراكب وأنماط الدمج وإزالة الخلفية والأقنعة تحتاج طبقة تركيب متقدمة.</small></>}
      {tool==="filter"&&<><h3><Sparkles/> الفلاتر</h3><div className="ve-actions">{[{id:"none",name:"أصلي"},{id:"warm",name:"دافئ"},{id:"mono",name:"أبيض وأسود"},{id:"vivid",name:"حيوي"},{id:"cinema",name:"سينمائي"}].map(f=><button className={filter===f.id?"active":""} key={f.id} onClick={()=>setFilter(f.id)}>{f.name}</button>)}</div><label>شدة الفلتر<input type="range" min="0" max="100" value={filterStrength} onChange={e=>setFilterStrength(Number(e.target.value))}/></label><small>المعاينة المباشرة متاحة؛ تطبيق الفلتر على كل المقاطع أثناء التصدير قيد التطوير.</small></>}
      {tool==="adjust"&&<><h3><SlidersHorizontal/> ضبط الصورة</h3>{[["السطوع",brightness,setBrightness],["التباين",contrast,setContrast],["التشبع",saturation,setSaturation]].map(([label,value,setter]:any)=><label key={label}>{label}<input type="range" min="0" max="200" value={value} onChange={e=>setter(Number(e.target.value))}/></label>)}<button onClick={()=>{setBrightness(100);setContrast(100);setSaturation(100);setFilter("none");}}>إعادة ضبط</button><small>التعريض والحرارة والحدة والظلال والإضاءات والحبيبات ستضاف في مرحلة ضبط متقدمة.</small></>}
      {tool==="ratio"&&<><h3><Crop/> أبعاد الفيديو والخلفية</h3><div className="ve-actions">{["9:16","1:1","4:5","16:9"].map(r=><button key={r} className={ratio===r?"active":""} onClick={()=>setRatio(r)}>{r}</button>)}</div><div className="ve-actions">{["blur","black","white"].map(v=><button key={v} className={background===v?"active":""} onClick={()=>setBackground(v)}>{v==="blur"?"تمويه":v==="black"?"أسود":"أبيض"}</button>)}</div><small>التكبير والتحريك داخل الإطار متاحان ضمن إعدادات المقطع لاحقاً.</small></>}
    </section>}
    <footer className="ve-footer"><button className="ve-download" disabled={!exportUrl||downloadStatus==="uploading"||downloadStatus==="starting"} onClick={downloadExport} style={{position:"relative",minWidth:118,display:"inline-flex",alignItems:"center",justifyContent:"center",gap:8,overflow:"visible"}}><Save size={17}/><span>{downloadStatus==="uploading"?"جارٍ الرفع":downloadStatus==="starting"?"بدء التنزيل":downloadStatus==="done"?"بدأ التنزيل":"حفظ الفيديو"}</span><span aria-live="polite" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",minWidth:downloadStatus==="uploading"?42:24,height:24,padding:"0 6px",borderRadius:14,background:downloadStatus==="uploading"?"#44dfa0":downloadStatus==="done"?"#237a55":"#263b32",color:downloadStatus==="uploading"?"#062016":"#ffffff",fontSize:11,fontWeight:800,lineHeight:1,boxShadow:"0 0 0 2px #101713"}}>{downloadStatus==="uploading"?`${downloadProgress??0}%`:downloadStatus==="starting"?"…":downloadStatus==="done"?"✓":"—"}</span>{downloadStatus==="uploading"&&<span style={{position:"absolute",bottom:0,right:0,left:0,height:3,background:"#44dfa0",width:`${downloadProgress??0}%`,borderRadius:3,transition:"width .15s"}}/>}</button><button className="ve-save" onClick={saveProject}><Save size={16}/> حفظ المشروع</button><button className="ve-next" disabled={!clips.length||exporting} onClick={()=>void exportPreview()}>{exporting?"جارٍ التصدير...":"التالي — تصدير"}<ArrowLeft size={16}/></button>{onUseAsStory&&<button className="ve-story" disabled={!clips.length} onClick={()=>void exportPreview(true)}>استخدام كقصة</button>}</footer>
    {toast&&<div className="ve-toast">{toast}</div>}
  </div>;
}
