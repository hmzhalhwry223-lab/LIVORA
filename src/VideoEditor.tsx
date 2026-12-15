import "./VideoEditor.css";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { supabase, supabasePublishableKey } from "./lib/supabase";
import * as tus from "tus-js-client";
import {
  ArrowLeft, ArrowRight, Captions, Copy, Crop, Film, Layers, Music2, Pause, Play, Plus,
  Scissors, SlidersHorizontal, Sparkles, Split, Trash2, Type, Volume2, Mic,
  Save, ImagePlus
} from "lucide-react";

type Clip = { id: string; file: File; url: string; name: string; duration: number; start: number; end: number; speed: number };
type Tool = "timeline" | "audio" | "text" | "overlay" | "filter" | "adjust" | "ratio";
type EditorLanguage = "ar"|"en"|"es"|"fr"|"zh"|"ja"|"pt"|"ko"|"tr";
type Props = { onClose: () => void; onUseAsStory?: (file: File) => void; onPublishAsReel?: (file: File) => void; language?: EditorLanguage };

const uid = () => Math.random().toString(36).slice(2, 10);
const tools: { id: Tool; label: string; icon: typeof Music2 }[] = [
  { id: "timeline", label: "القص والخط", icon: Scissors }, { id: "audio", label: "الصوت", icon: Music2 }, { id: "text", label: "نصوص", icon: Type },
  { id: "overlay", label: "تراكب", icon: Layers }, { id: "filter", label: "فلترة", icon: Sparkles },
  { id: "adjust", label: "تعديل", icon: SlidersHorizontal }, { id: "ratio", label: "النسبة", icon: Crop }
];

export default function VideoEditor({ onClose, onUseAsStory, onPublishAsReel, language = "ar" }: Props) {
  const editorLabels = ({"ar":["rtl","استوديو LIVORA","محرر الفيديو الاحترافي","مساحة العمل","معاينة المشروع","ابدأ مشروعك الإبداعي","أضف مقطع فيديو أو صورًا وابدأ التحرير","إضافة ملفات","لم تتم إضافة مقاطع","MP4 · MOV · صور","ث","القص والخط الزمني","الصوت","نصوص","تراكب","فلترة","تعديل","النسبة","تصدير الفيديو","جارٍ التصدير","حفظ الفيديو","حفظ المشروع","جاهز","استخدام كقصة"],"en":["ltr","LIVORA Studio","Professional Video Editor","Workspace","Project preview","Start your creative project","Add a video clip or photos to start editing","Add files","No clips added","MP4 · MOV · Images","sec","Trim & timeline","Audio","Text","Overlay","Filters","Adjust","Ratio","Export video","Exporting…","Save video","Save project","Ready","Use as story"],"es":["ltr","Estudio LIVORA","Editor de vídeo profesional","Espacio de trabajo","Vista previa del proyecto","Empieza tu proyecto creativo","Añade un vídeo o fotos para empezar a editar","Añadir archivos","No hay clips añadidos","MP4 · MOV · Imágenes","s","Recorte y línea de tiempo","Audio","Texto","Superposición","Filtros","Ajustes","Formato","Exportar vídeo","Exportando…","Guardar vídeo","Guardar proyecto","Listo","Usar como historia"],"fr":["ltr","Studio LIVORA","Éditeur vidéo professionnel","Espace de travail","Aperçu du projet","Commencez votre projet créatif","Ajoutez une vidéo ou des photos pour commencer","Ajouter des fichiers","Aucun clip ajouté","MP4 · MOV · Images","s","Découpage et timeline","Audio","Texte","Superposition","Filtres","Réglages","Format","Exporter la vidéo","Exportation…","Enregistrer la vidéo","Enregistrer le projet","Prêt","Utiliser en story"],"zh":["ltr","LIVORA 工作室","专业视频编辑器","工作区","项目预览","开始你的创意项目","添加视频片段或照片以开始编辑","添加文件","尚未添加片段","MP4 · MOV · 图片","秒","剪辑与时间轴","音频","文字","叠加","滤镜","调整","比例","导出视频","正在导出…","保存视频","保存项目","就绪","用作快拍"],"ja":["ltr","LIVORA スタジオ","プロ動画エディター","ワークスペース","プロジェクトプレビュー","クリエイティブな制作を始めましょう","動画または写真を追加して編集を開始","ファイルを追加","クリップはまだありません","MP4 · MOV · 画像","秒","トリミングとタイムライン","音声","テキスト","オーバーレイ","フィルター","調整","比率","動画を書き出す","書き出し中…","動画を保存","プロジェクトを保存","準備完了","ストーリーに使用"],"pt":["ltr","Estúdio LIVORA","Editor de vídeo profissional","Área de trabalho","Prévia do projeto","Comece seu projeto criativo","Adicione um vídeo ou fotos para começar a editar","Adicionar arquivos","Nenhum clipe adicionado","MP4 · MOV · Imagens","s","Corte e linha do tempo","Áudio","Texto","Sobreposição","Filtros","Ajustes","Proporção","Exportar vídeo","Exportando…","Salvar vídeo","Salvar projeto","Pronto","Usar como story"],"ko":["ltr","LIVORA 스튜디오","전문 동영상 편집기","작업 공간","프로젝트 미리보기","창작 프로젝트 시작하기","편집을 시작하려면 동영상이나 사진을 추가하세요","파일 추가","추가된 클립 없음","MP4 · MOV · 이미지","초","자르기 및 타임라인","오디오","텍스트","오버레이","필터","조정","비율","동영상 내보내기","내보내는 중…","동영상 저장","프로젝트 저장","준비됨","스토리로 사용"],"tr":["ltr","LIVORA Stüdyosu","Profesyonel Video Düzenleyici","Çalışma alanı","Proje önizlemesi","Yaratıcı projenize başlayın","Düzenlemeye başlamak için video veya fotoğraf ekleyin","Dosya ekle","Henüz klip eklenmedi","MP4 · MOV · Görseller","sn","Kesme ve zaman çizelgesi","Ses","Metin","Kaplama","Filtreler","Ayarla","Oran","Videoyu dışa aktar","Dışa aktarılıyor…","Videoyu kaydet","Projeyi kaydet","Hazır","Hikâye olarak kullan"]} as Record<string,string[]>)[language] || ({"ar":["rtl","استوديو LIVORA","محرر الفيديو الاحترافي","مساحة العمل","معاينة المشروع","ابدأ مشروعك الإبداعي","أضف مقطع فيديو أو صورًا وابدأ التحرير","إضافة ملفات","لم تتم إضافة مقاطع","MP4 · MOV · صور","ث","القص والخط الزمني","الصوت","نصوص","تراكب","فلترة","تعديل","النسبة","تصدير الفيديو","جارٍ التصدير","حفظ الفيديو","حفظ المشروع","جاهز","استخدام كقصة"],"en":["ltr","LIVORA Studio","Professional Video Editor","Workspace","Project preview","Start your creative project","Add a video clip or photos to start editing","Add files","No clips added","MP4 · MOV · Images","sec","Trim & timeline","Audio","Text","Overlay","Filters","Adjust","Ratio","Export video","Exporting…","Save video","Save project","Ready","Use as story"],"es":["ltr","Estudio LIVORA","Editor de vídeo profesional","Espacio de trabajo","Vista previa del proyecto","Empieza tu proyecto creativo","Añade un vídeo o fotos para empezar a editar","Añadir archivos","No hay clips añadidos","MP4 · MOV · Imágenes","s","Recorte y línea de tiempo","Audio","Texto","Superposición","Filtros","Ajustes","Formato","Exportar vídeo","Exportando…","Guardar vídeo","Guardar proyecto","Listo","Usar como historia"],"fr":["ltr","Studio LIVORA","Éditeur vidéo professionnel","Espace de travail","Aperçu du projet","Commencez votre projet créatif","Ajoutez une vidéo ou des photos pour commencer","Ajouter des fichiers","Aucun clip ajouté","MP4 · MOV · Images","s","Découpage et timeline","Audio","Texte","Superposition","Filtres","Réglages","Format","Exporter la vidéo","Exportation…","Enregistrer la vidéo","Enregistrer le projet","Prêt","Utiliser en story"],"zh":["ltr","LIVORA 工作室","专业视频编辑器","工作区","项目预览","开始你的创意项目","添加视频片段或照片以开始编辑","添加文件","尚未添加片段","MP4 · MOV · 图片","秒","剪辑与时间轴","音频","文字","叠加","滤镜","调整","比例","导出视频","正在导出…","保存视频","保存项目","就绪","用作快拍"],"ja":["ltr","LIVORA スタジオ","プロ動画エディター","ワークスペース","プロジェクトプレビュー","クリエイティブな制作を始めましょう","動画または写真を追加して編集を開始","ファイルを追加","クリップはまだありません","MP4 · MOV · 画像","秒","トリミングとタイムライン","音声","テキスト","オーバーレイ","フィルター","調整","比率","動画を書き出す","書き出し中…","動画を保存","プロジェクトを保存","準備完了","ストーリーに使用"],"pt":["ltr","Estúdio LIVORA","Editor de vídeo profissional","Área de trabalho","Prévia do projeto","Comece seu projeto criativo","Adicione um vídeo ou fotos para começar a editar","Adicionar arquivos","Nenhum clipe adicionado","MP4 · MOV · Imagens","s","Corte e linha do tempo","Áudio","Texto","Sobreposição","Filtros","Ajustes","Proporção","Exportar vídeo","Exportando…","Salvar vídeo","Salvar projeto","Pronto","Usar como story"],"ko":["ltr","LIVORA 스튜디오","전문 동영상 편집기","작업 공간","프로젝트 미리보기","창작 프로젝트 시작하기","편집을 시작하려면 동영상이나 사진을 추가하세요","파일 추가","추가된 클립 없음","MP4 · MOV · 이미지","초","자르기 및 타임라인","오디오","텍스트","오버레이","필터","조정","비율","동영상 내보내기","내보내는 중…","동영상 저장","프로젝트 저장","준비됨","스토리로 사용"],"tr":["ltr","LIVORA Stüdyosu","Profesyonel Video Düzenleyici","Çalışma alanı","Proje önizlemesi","Yaratıcı projenize başlayın","Düzenlemeye başlamak için video veya fotoğraf ekleyin","Dosya ekle","Henüz klip eklenmedi","MP4 · MOV · Görseller","sn","Kesme ve zaman çizelgesi","Ses","Metin","Kaplama","Filtreler","Ayarla","Oran","Videoyu dışa aktar","Dışa aktarılıyor…","Videoyu kaydet","Projeyi kaydet","Hazır","Hikâye olarak kullan"]} as Record<string,string[]>).ar;
  const rtl = editorLabels[0] === "rtl";
  const toolLabels:Record<Tool,string>={timeline:(language==="ar"?"قص الفيديو":editorLabels[11]),audio:editorLabels[12],text:editorLabels[13],overlay:editorLabels[14],filter:editorLabels[15],adjust:editorLabels[16],ratio:editorLabels[17]};
  const panelTranslations = {"en":{"رجوع":"Back","أدوات تحرير LIVORA":"LIVORA editing tools","استوديو الصوت":"Audio studio","أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.":"Add music and voiceover, then adjust them before export.","إضافة موسيقى":"Add music","اختر ملفاً صوتياً من جهازك":"Choose an audio file from your device","إيقاف التسجيل":"Stop recording","إعادة تسجيل التعليق":"Record voiceover again","تسجيل تعليق صوتي":"Record voiceover","التسجيل جارٍ الآن — اضغط للإيقاف":"Recording in progress — tap to stop","تم حفظ التسجيل ويمكنك إعادة تسجيله":"Recording saved. You can record again.","سجّل صوتك ليظهر مع الفيديو":"Record your voice to add it to the video","إيقاف":"Stop","إعادة":"Again","بدء التسجيل":"Start recording","صوت الفيديو الأصلي":"Original video audio","مكتوم أثناء التصدير":"Muted during export","مفعّل أثناء التصدير":"Enabled during export","تشغيل الصوت":"Turn sound on","كتم الصوت":"Mute sound","الموسيقى المضافة":"Added music","استمع للملف وحدد الجزء المستخدم":"Listen and choose the section to use","موسيقى":"Music","معاينة":"Preview","مدة الملف":"File duration","التعليق الصوتي":"Voiceover","التسجيل الذي أضفته للمشروع":"Recording added to this project","صوتك":"Your voice","تحديد جزء الموسيقى":"Select music section","حرّك المؤشرين لاختيار بداية ونهاية المقطع":"Move the handles to choose the start and end","بداية المقطع":"Start","نهاية المقطع":"End","الجزء المحدد":"Selected section","إعادة ضبط التحديد":"Reset selection","إعدادات الموسيقى":"Music settings","اضبط مستوى الصوت ونعومة البداية والنهاية":"Adjust volume and fade in/out","مستوى صوت الموسيقى":"Music volume","تلاشي الدخول":"Fade in","تلاشي الخروج":"Fade out","ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.":"Music and voiceover will be included in the exported video.","النصوص والترجمة":"Text & captions","اكتب النص هنا":"Type your text here","حجم النص — اسحب النص داخل الفيديو لتحريكه":"Text size — drag the text on the video to move it","إرجاع النص للوسط":"Center text","اسحب النص بإصبعك لتغيير مكانه":"Drag the text with your finger to reposition it","خلفية النص":"Text background","ترجمة تلقائية":"Auto captions","التراكب":"Overlay","إضافة صورة فوق الفيديو":"Add image over video","الشفافية":"Opacity","الفلاتر":"Filters","أصلي":"Original","دافئ":"Warm","أبيض وأسود":"Black & white","حيوي":"Vivid","سينمائي":"Cinematic","شدة الفلتر":"Filter strength","ضبط الصورة":"Image adjustments","السطوع":"Brightness","التباين":"Contrast","التشبع":"Saturation","إعادة ضبط":"Reset","أبعاد الفيديو والخلفية":"Video ratio & background","تمويه":"Blur","أسود":"Black","أبيض":"White"},"es":{"رجوع":"Volver","أدوات تحرير LIVORA":"Herramientas de edición LIVORA","استوديو الصوت":"Estudio de audio","أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.":"Añade música y voz en off y ajústalas antes de exportar.","إضافة موسيقى":"Añadir música","اختر ملفاً صوتياً من جهازك":"Elige un archivo de audio de tu dispositivo","إيقاف التسجيل":"Detener grabación","إعادة تسجيل التعليق":"Grabar voz de nuevo","تسجيل تعليق صوتي":"Grabar voz en off","التسجيل جارٍ الآن — اضغط للإيقاف":"Grabando — pulsa para detener","تم حفظ التسجيل ويمكنك إعادة تسجيله":"Grabación guardada. Puedes grabar otra vez.","سجّل صوتك ليظهر مع الفيديو":"Graba tu voz para añadirla al vídeo","إيقاف":"Detener","إعادة":"Otra vez","بدء التسجيل":"Iniciar grabación","صوت الفيديو الأصلي":"Sonido original del vídeo","مكتوم أثناء التصدير":"Silenciado durante la exportación","مفعّل أثناء التصدير":"Activado durante la exportación","تشغيل الصوت":"Activar sonido","كتم الصوت":"Silenciar sonido","الموسيقى المضافة":"Música añadida","استمع للملف وحدد الجزء المستخدم":"Escucha y elige el fragmento que deseas usar","موسيقى":"Música","معاينة":"Vista previa","مدة الملف":"Duración del archivo","التعليق الصوتي":"Voz en off","التسجيل الذي أضفته للمشروع":"Grabación añadida al proyecto","صوتك":"Tu voz","تحديد جزء الموسيقى":"Seleccionar fragmento de música","حرّك المؤشرين لاختيار بداية ونهاية المقطع":"Mueve los controles para elegir el inicio y el final","بداية المقطع":"Inicio","نهاية المقطع":"Final","الجزء المحدد":"Fragmento seleccionado","إعادة ضبط التحديد":"Restablecer selección","إعدادات الموسيقى":"Ajustes de música","اضبط مستوى الصوت ونعومة البداية والنهاية":"Ajusta el volumen y los fundidos","مستوى صوت الموسيقى":"Volumen de música","تلاشي الدخول":"Fundido de entrada","تلاشي الخروج":"Fundido de salida","ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.":"La música y la voz se incluirán al exportar.","النصوص والترجمة":"Texto y subtítulos","اكتب النص هنا":"Escribe tu texto aquí","حجم النص — اسحب النص داخل الفيديو لتحريكه":"Tamaño del texto — arrastra el texto en el vídeo para moverlo","إرجاع النص للوسط":"Centrar texto","اسحب النص بإصبعك لتغيير مكانه":"Arrastra el texto con el dedo para cambiar su posición","خلفية النص":"Fondo del texto","ترجمة تلقائية":"Subtítulos automáticos","التراكب":"Superposición","إضافة صورة فوق الفيديو":"Añadir imagen sobre el vídeo","الشفافية":"Opacidad","الفلاتر":"Filtros","أصلي":"Original","دافئ":"Cálido","أبيض وأسود":"Blanco y negro","حيوي":"Vívido","سينمائي":"Cinemático","شدة الفلتر":"Intensidad del filtro","ضبط الصورة":"Ajustes de imagen","السطوع":"Brillo","التباين":"Contraste","التشبع":"Saturación","إعادة ضبط":"Restablecer","أبعاد الفيديو والخلفية":"Formato y fondo del vídeo","تمويه":"Desenfoque","أسود":"Negro","أبيض":"Blanco"},"fr":{"رجوع":"Retour","أدوات تحرير LIVORA":"Outils de montage LIVORA","استوديو الصوت":"Studio audio","أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.":"Ajoutez musique et voix off, puis réglez-les avant l’export.","إضافة موسيقى":"Ajouter une musique","اختر ملفاً صوتياً من جهازك":"Choisissez un fichier audio sur votre appareil","إيقاف التسجيل":"Arrêter l’enregistrement","إعادة تسجيل التعليق":"Réenregistrer la voix off","تسجيل تعليق صوتي":"Enregistrer une voix off","التسجيل جارٍ الآن — اضغط للإيقاف":"Enregistrement en cours — appuyez pour arrêter","تم حفظ التسجيل ويمكنك إعادة تسجيله":"Enregistrement sauvegardé. Vous pouvez recommencer.","سجّل صوتك ليظهر مع الفيديو":"Enregistrez votre voix pour l’ajouter à la vidéo","إيقاف":"Arrêter","إعادة":"Encore","بدء التسجيل":"Démarrer l’enregistrement","صوت الفيديو الأصلي":"Son original de la vidéo","مكتوم أثناء التصدير":"Coupé pendant l’export","مفعّل أثناء التصدير":"Activé pendant l’export","تشغيل الصوت":"Activer le son","كتم الصوت":"Couper le son","الموسيقى المضافة":"Musique ajoutée","استمع للملف وحدد الجزء المستخدم":"Écoutez et choisissez la partie à utiliser","موسيقى":"Musique","معاينة":"Aperçu","مدة الملف":"Durée du fichier","التعليق الصوتي":"Voix off","التسجيل الذي أضفته للمشروع":"Enregistrement ajouté au projet","صوتك":"Votre voix","تحديد جزء الموسيقى":"Choisir un extrait musical","حرّك المؤشرين لاختيار بداية ونهاية المقطع":"Déplacez les poignées pour choisir le début et la fin","بداية المقطع":"Début","نهاية المقطع":"Fin","الجزء المحدد":"Extrait sélectionné","إعادة ضبط التحديد":"Réinitialiser la sélection","إعدادات الموسيقى":"Réglages musicaux","اضبط مستوى الصوت ونعومة البداية والنهاية":"Réglez le volume et les fondus","مستوى صوت الموسيقى":"Volume de la musique","تلاشي الدخول":"Fondu d’entrée","تلاشي الخروج":"Fondu de sortie","ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.":"La musique et la voix off seront incluses à l’export.","النصوص والترجمة":"Texte et sous-titres","اكتب النص هنا":"Saisissez votre texte ici","حجم النص — اسحب النص داخل الفيديو لتحريكه":"Taille du texte — faites glisser le texte pour le déplacer","إرجاع النص للوسط":"Centrer le texte","اسحب النص بإصبعك لتغيير مكانه":"Faites glisser le texte avec le doigt","خلفية النص":"Arrière-plan du texte","ترجمة تلقائية":"Sous-titres automatiques","التراكب":"Superposition","إضافة صورة فوق الفيديو":"Ajouter une image sur la vidéo","الشفافية":"Opacité","الفلاتر":"Filtres","أصلي":"Original","دافئ":"Chaud","أبيض وأسود":"Noir et blanc","حيوي":"Vif","سينمائي":"Cinématique","شدة الفلتر":"Intensité du filtre","ضبط الصورة":"Réglages de l’image","السطوع":"Luminosité","التباين":"Contraste","التشبع":"Saturation","إعادة ضبط":"Réinitialiser","أبعاد الفيديو والخلفية":"Format et arrière-plan vidéo","تمويه":"Flou","أسود":"Noir","أبيض":"Blanc"}} as Record<string,Record<string,string>>;
  const tr = (value:string) => language==="ar" ? value : (panelTranslations[language]?.[value] || value);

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
  const [audioTrackTitle, setAudioTrackTitle] = useState("");
  const [musicTracks, setMusicTracks] = useState<Array<{id:string;title:string;artist:string;audio_url:string;duration_seconds:number|null;user_id:string;genre:string|null;language_code:string;license_name:string|null;license_url:string|null;attribution:string|null;source_name:string|null;source_url:string|null;is_curated:boolean}>>([]);
  const [musicLanguage, setMusicLanguage] = useState("all");
  const [musicGenre, setMusicGenre] = useState("all");
  const [musicUploadLanguage, setMusicUploadLanguage] = useState("ar");
  const [musicUploadGenre, setMusicUploadGenre] = useState("other");
  const [musicUploadLicense, setMusicUploadLicense] = useState("");
  const [musicUploadSourceUrl, setMusicUploadSourceUrl] = useState("");
  const [musicUploadLicenseUrl, setMusicUploadLicenseUrl] = useState("");
  const [musicUploadAttribution, setMusicUploadAttribution] = useState("");
  const [musicUploadSource, setMusicUploadSource] = useState("");
  const [musicSearch, setMusicSearch] = useState("");
  const [musicLibraryLoading, setMusicLibraryLoading] = useState(false);
  const [musicUploading, setMusicUploading] = useState(false);
  const [musicUploadTitle, setMusicUploadTitle] = useState("");
  const [musicUploadArtist, setMusicUploadArtist] = useState("");
  const [musicUploadFile, setMusicUploadFile] = useState<File|null>(null);
  const [musicRightsConfirmed, setMusicRightsConfirmed] = useState(false);
  const [audioVolume, setAudioVolume] = useState(80);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioStart, setAudioStart] = useState(0);
  const [audioEnd, setAudioEnd] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicCurrentTime, setMusicCurrentTime] = useState(0);
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [voiceCurrentTime, setVoiceCurrentTime] = useState(0);
  const [voiceDuration, setVoiceDuration] = useState(0);
  const [videoMuted, setVideoMuted] = useState(false);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [overlayUrl, setOverlayUrl] = useState("");
  const [overlayOpacity, setOverlayOpacity] = useState(75);
  const [exporting, setExporting] = useState(false);
  const [exportRemaining, setExportRemaining] = useState(0);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportUrl, setExportUrl] = useState("");
  const [exportFile, setExportFile] = useState<File | null>(null);
  const [exportFileName, setExportFileName] = useState("LIVORA-video.webm");
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [downloadRemaining, setDownloadRemaining] = useState<number | null>(null);
  const [downloadStatus, setDownloadStatus] = useState<"idle"|"uploading"|"starting"|"done"|"error">("idle");
  const [recording, setRecording] = useState(false);
  const [voiceUrl, setVoiceUrl] = useState("");
  const [toast, setToast] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const voiceAudioRef = useRef<HTMLAudioElement>(null);
  const voiceRecorder = useRef<MediaRecorder | null>(null);
  const voiceChunks = useRef<Blob[]>([]);
  const selectedClip = clips.find(c => c.id === selected) || clips[0];
  const totalDuration = useMemo(() => clips.reduce((n,c) => n + (Number.isFinite(c.end)&&Number.isFinite(c.start)&&Number.isFinite(c.speed)&&c.speed>0?Math.max(0,c.end-c.start)/c.speed:0),0),[clips]);

  useEffect(() => () => { clips.forEach(c=>URL.revokeObjectURL(c.url)); if(audioUrl)URL.revokeObjectURL(audioUrl); if(overlayUrl)URL.revokeObjectURL(overlayUrl); if(voiceUrl)URL.revokeObjectURL(voiceUrl); },[]);
  useEffect(() => () => { if(exportUrl) URL.revokeObjectURL(exportUrl); },[exportUrl]);
  useEffect(() => { if(audioRef.current) audioRef.current.volume=audioVolume/100; },[audioVolume,audioUrl]);
  useEffect(() => { if(videoRef.current) videoRef.current.playbackRate=selectedClip?.speed || 1; },[selectedClip?.id,selectedClip?.speed]);
  const notify=(message:string)=>{setToast(message);window.setTimeout(()=>setToast(""),2600);};
  const loadMusicLibrary=async()=>{
    setMusicLibraryLoading(true);
    try{
      const {data,error}=await supabase.from("livora_music_tracks").select("id,title,artist,audio_url,duration_seconds,user_id,genre,language_code,license_name,license_url,attribution,source_name,source_url,is_curated").order("created_at",{ascending:false}).limit(200);
      if(error)throw error;
      setMusicTracks((data||[]) as typeof musicTracks);
    }catch(error){console.error("Music library load failed:",error);notify("تعذر تحميل مكتبة الموسيقى حالياً.");}
    finally{setMusicLibraryLoading(false);}
  };
  useEffect(()=>{if(tool==="audio")void loadMusicLibrary();},[tool]);
  const uploadMusicTrack=async()=>{
    if(!musicUploadFile||!musicUploadTitle.trim()||!musicUploadArtist.trim()){notify("أدخل اسم الأغنية والفنان واختر الملف.");return;}
    if(!musicRightsConfirmed){notify("أكد أنك تملك حقوق الأغنية أو إذن استخدامها.");return;}
    if(!musicUploadLicense.trim()){notify("أدخل نوع ترخيص الأغنية.");return;}
    if(!musicUploadFile.type.startsWith("audio/")||musicUploadFile.size>100*1024*1024){notify("اختر ملفاً صوتياً لا يتجاوز 100MB.");return;}
    setMusicUploading(true);
    try{
      const {data:{session},error:sessionError}=await supabase.auth.getSession();
      if(sessionError||!session?.user)throw new Error("سجّل الدخول أولاً لرفع الموسيقى.");
      const extension=(musicUploadFile.name.split(".").pop()||"mp3").replace(/[^a-zA-Z0-9]/g,"").toLowerCase()||"mp3";
      const path=`${session.user.id}/${crypto.randomUUID()}.${extension}`;
      const {error:uploadError}=await supabase.storage.from("livora-music").upload(path,musicUploadFile,{contentType:musicUploadFile.type,upsert:false});
      if(uploadError)throw uploadError;
      const {data:{publicUrl}}=supabase.storage.from("livora-music").getPublicUrl(path);
      const metadata=new Audio(URL.createObjectURL(musicUploadFile));
      const duration=await new Promise<number>(resolve=>{metadata.onloadedmetadata=()=>resolve(Number.isFinite(metadata.duration)?Math.round(metadata.duration):0);metadata.onerror=()=>resolve(0);});
      URL.revokeObjectURL(metadata.src);
      const {data:insertedTrack,error:insertError}=await supabase.from("livora_music_tracks").insert({user_id:session.user.id,title:musicUploadTitle.trim(),artist:musicUploadArtist.trim(),audio_path:path,audio_url:publicUrl,duration_seconds:duration||null,genre:musicUploadGenre,language_code:musicUploadLanguage,license_name:musicUploadLicense.trim(),license_url:musicUploadLicenseUrl.trim()||null,attribution:musicUploadAttribution.trim()||null,source_name:musicUploadSource.trim()||"User upload",source_url:musicUploadSourceUrl.trim()||null,is_curated:false}).select("id,title,artist,audio_url,duration_seconds,user_id,genre,language_code,license_name,license_url,attribution,source_name,source_url,is_curated").single();
      if(insertError)throw insertError;
      if(!insertedTrack)throw new Error("لم يتم حفظ بيانات الأغنية.");
      setMusicTracks(current=>[insertedTrack as typeof musicTracks[number],...current]);
      setMusicUploadTitle("");setMusicUploadArtist("");setMusicUploadFile(null);setMusicRightsConfirmed(false);setMusicUploadLicense("");setMusicUploadLicenseUrl("");setMusicUploadAttribution("");setMusicUploadSource("");setMusicUploadSourceUrl("");
      notify("تمت إضافة الأغنية إلى مكتبة LIVORA.");
    }catch(error){console.error("Music upload failed:",error);notify(error instanceof Error?error.message:"تعذر رفع الأغنية.");}
    finally{setMusicUploading(false);}
  };
  const chooseLibraryTrack=(track:typeof musicTracks[number])=>{
    setAudioUrl(track.audio_url);setAudioTrackTitle(`${track.title} — ${track.artist}`);setAudioDuration(track.duration_seconds||0);setAudioStart(0);setAudioEnd(0);setMusicCurrentTime(0);setMusicPlaying(false);setTool("audio");
  };
  const formatTime=(seconds:number)=>{const safe=Number.isFinite(seconds)?Math.max(0,seconds):0;return `${Math.floor(safe/60)}:${String(Math.floor(safe%60)).padStart(2,"0")}`;};
  const startTextDrag=(e:PointerEvent<HTMLDivElement>)=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);dragText.current={pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,originX:textX,originY:textY};};
  const moveTextDrag=(e:React.PointerEvent<HTMLDivElement>)=>{const drag=dragText.current;if(!drag||drag.pointerId!==e.pointerId)return;const bounds=e.currentTarget.parentElement?.getBoundingClientRect();if(!bounds)return;setTextX(Math.max(5,Math.min(95,drag.originX+(e.clientX-drag.startX)/bounds.width*100)));setTextY(Math.max(5,Math.min(95,drag.originY+(e.clientY-drag.startY)/bounds.height*100)));};
  const endTextDrag=(e:React.PointerEvent<HTMLDivElement>)=>{if(dragText.current?.pointerId===e.pointerId)dragText.current=null;};
  const previewTrim=()=>{if(!selectedClip||!videoRef.current)return;videoRef.current.currentTime=selectedClip.start;void videoRef.current.play();};
  const addFiles=(files:FileList|null)=>{
    if(!files)return;
    const incoming=Array.from(files).filter(f=>f.type.startsWith("video/")||f.type.startsWith("image/"));
    const next=incoming.map(file=>({id:uid(),file,url:URL.createObjectURL(file),name:file.name,duration:0,start:0,end:0,speed:1}));
    setClips(old=>[...old,...next]); if(!selected&&next[0])setSelected(next[0].id);
  };
  const updateClip=(id:string,patch:Partial<Clip>)=>setClips(old=>old.map(c=>c.id===id?{...c,...patch}:c));
  const removeClip=(id:string)=>{setClips(old=>{const item=old.find(c=>c.id===id);if(item)URL.revokeObjectURL(item.url);const rest=old.filter(c=>c.id!==id);if(selected===id)setSelected(rest[0]?.id||"");return rest;});};
  const splitClip=()=>{if(!selectedClip||!selectedClip.duration){notify("انتظر تحميل مدة المقطع أولاً");return;}const mid=(selectedClip.start+selectedClip.end)/2;updateClip(selectedClip.id,{end:mid});const clone={...selectedClip,id:uid(),start:mid};setClips(old=>{const i=old.findIndex(c=>c.id===selected);const a=[...old];a.splice(i+1,0,clone);return a;});};
  const duplicateClip=()=>{if(!selectedClip)return;const clone={...selectedClip,id:uid()};setClips(old=>{const i=old.findIndex(c=>c.id===selected);const a=[...old];a.splice(i+1,0,clone);return a;});setSelected(clone.id);};
  const startVoice=async()=>{try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});const recorder=new MediaRecorder(stream);voiceChunks.current=[];recorder.ondataavailable=e=>{if(e.data.size)voiceChunks.current.push(e.data);};recorder.onstop=()=>{const blob=new Blob(voiceChunks.current,{type:recorder.mimeType||"audio/webm"});setVoiceUrl(URL.createObjectURL(blob));stream.getTracks().forEach(t=>t.stop());setRecording(false);};voiceRecorder.current=recorder;recorder.start();setRecording(true);}catch{notify("تعذر الوصول إلى الميكروفون. تحقق من الإذن.");}};
  const stopVoice=()=>voiceRecorder.current?.stop();
  const saveProject=()=>{try{localStorage.setItem("livora-video-project",JSON.stringify({name:"مشروع LIVORA",clipNames:clips.map(c=>c.name),text,ratio,filter,brightness,contrast,saturation}));notify("تم حفظ إعدادات المشروع على هذا الجهاز");}catch{notify("تعذر حفظ المشروع");}};
  const downloadExport=async()=>{
    if(!exportFile||!exportUrl){notify("صدّر الفيديو أولاً، ثم حاول حفظه.");return;}
    if(downloadStatus==="uploading"||downloadStatus==="starting")return;
    if(exportFile.size>50*1024*1024){notify("حجم الفيديو أكبر من 50 ميغابايت؛ قلّل مدة الفيديو أو جودته.");return;}
    setDownloadProgress(0);setDownloadRemaining(null);setDownloadStatus("uploading");
    const uploadStartedAt=Date.now();
    try{
      const {data:{session},error:sessionError}=await supabase.auth.getSession();
      if(sessionError||!session?.user)throw new Error("سجّل الدخول إلى LIVORA أولاً حتى نحفظ الفيديو مؤقتاً.");
      const filePath=`${session.user.id}/video-exports/${crypto.randomUUID()}-${exportFileName}`;
      const endpoint="https://kjisrmzulifukhglftnr.storage.supabase.co/storage/v1/upload/resumable";
      await new Promise<void>((resolve,reject)=>{
        const upload=new tus.Upload(exportFile,{
          endpoint,
          retryDelays:[0,3000,5000,10000,20000],
          headers:{authorization:`Bearer ${session.access_token}`,apikey:supabasePublishableKey,"x-upsert":"false"},
          uploadDataDuringCreation:true,
          removeFingerprintOnSuccess:true,
          chunkSize:6*1024*1024,
          metadata:{bucketName:"livora-post-media",objectName:filePath,contentType:(exportFile.type||"application/octet-stream").split(";")[0].trim(),cacheControl:"3600"},
          onError:error=>reject(error),
          onProgress:(uploaded,total)=>{const percent=Math.min(99,Math.round(uploaded/total*100));setDownloadProgress(percent);const elapsed=(Date.now()-uploadStartedAt)/1000;const rate=elapsed>1?uploaded/elapsed:0;setDownloadRemaining(rate>0?Math.ceil((total-uploaded)/rate):null);},
          onSuccess:()=>resolve()
        });
        void upload.findPreviousUploads().then(previous=>{
          if(previous.length)upload.resumeFromPreviousUpload(previous[0]);
          upload.start();
        }).catch(reject);
      });
      setDownloadProgress(100);setDownloadRemaining(0);setDownloadStatus("starting");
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
    const clipEnd=Math.min(selectedClip.end||selectedClip.duration,selectedClip.duration);
    const clipLength=Math.max(0,clipEnd-selectedClip.start);
    if(clipLength<=0){notify("حدد بداية ونهاية صحيحتين للمقطع.");return;}
    if(clipLength>300){notify("الحد الأقصى لتصدير الفيديو 5 دقائق. قص المقطع إلى 5 دقائق أو أقل.");return;}
    setExportRemaining(Math.ceil(clipLength));setExportProgress(0);
    setExporting(true);
    let exportAudioContext:AudioContext|null=null;
    const exportAudioElements:HTMLAudioElement[]=[];
    try{
      const canvas=document.createElement("canvas");canvas.width=720;canvas.height=ratio==="16:9"?405:ratio==="1:1"?720:ratio==="4:5"?900:1280;
      const ctx=canvas.getContext("2d",{alpha:false,desynchronized:true});if(!ctx)throw new Error("canvas");
      const canvasStream=canvas.captureStream(24);
      // Capture original video audio only when the user has not muted it.
      const sourceVideo=video as HTMLVideoElement & {captureStream?:()=>MediaStream;mozCaptureStream?:()=>MediaStream};
      const mediaStream=sourceVideo.captureStream?.()||sourceVideo.mozCaptureStream?.();
      const originalAudioTracks=videoMuted?[]:(mediaStream?.getAudioTracks()||[]);
      const mixedAudioTracks:MediaStreamTrack[]=[...originalAudioTracks];
      // Mix added music and recorded voice-over into the final recording.
      if(audioUrl||voiceUrl){
        const AudioContextCtor=window.AudioContext;
        if(!AudioContextCtor)throw new Error("الصوت الإضافي غير مدعوم في هذا المتصفح.");
        exportAudioContext=new AudioContextCtor();
        const destination=exportAudioContext.createMediaStreamDestination();
        const addAudioLayer=(url:string,volume:number,loop:boolean,fade:boolean,trimStart=0,trimEnd=0)=>{
          const element=new Audio(url);element.preload="auto";element.loop=loop;element.volume=1;exportAudioElements.push(element);
          if(url===audioUrl){element.onloadedmetadata=()=>{element.currentTime=trimStart;};element.ontimeupdate=()=>{if(trimEnd>trimStart&&element.currentTime>=trimEnd){element.pause();element.ontimeupdate=null;}};}
          const source=exportAudioContext!.createMediaElementSource(element);
          const gain=exportAudioContext!.createGain();gain.gain.value=volume;
          source.connect(gain);gain.connect(destination);
          if(fade){
            const now=exportAudioContext!.currentTime;
            const fadeInDuration=Math.min(fadeIn,clipLength);
            const musicLength=url===audioUrl&&trimEnd>trimStart?Math.min(clipLength,trimEnd-trimStart):clipLength;
            const fadeOutDuration=Math.min(fadeOut,musicLength);
            gain.gain.setValueAtTime(0,now);
            if(fadeInDuration>0)gain.gain.linearRampToValueAtTime(volume,now+fadeInDuration);
            else gain.gain.setValueAtTime(volume,now);
            if(fadeOutDuration>0){gain.gain.setValueAtTime(volume,now+Math.max(0,musicLength-fadeOutDuration));gain.gain.linearRampToValueAtTime(0,now+musicLength);}
          }
        };
        if(audioUrl)addAudioLayer(audioUrl,audioVolume/100,false,true,audioStart,audioEnd||audioDuration);
        if(voiceUrl)addAudioLayer(voiceUrl,1,false,false);
        mixedAudioTracks.push(...destination.stream.getAudioTracks());
        await exportAudioContext.resume();
      }
      const canvasVideoTrack=canvasStream.getVideoTracks()[0];if(canvasVideoTrack)canvasVideoTrack.contentHint="motion";const stream=new MediaStream([...canvasStream.getVideoTracks(),...mixedAudioTracks]);
      const recorderOptions:MediaRecorderOptions={videoBitsPerSecond:1200000,audioBitsPerSecond:96000};
      let recorder:MediaRecorder|undefined;
      let recorderErrors:string[]=[];
      // Let Pi Browser choose its native recording format first; isTypeSupported can be unreliable on mobile browsers.
      try{recorder=new MediaRecorder(stream,recorderOptions);}catch(error){recorderErrors.push(error instanceof Error?error.message:String(error));}
      if(!recorder){
        const mimeCandidates=["video/webm","video/webm;codecs=vp9","video/webm;codecs=vp8","video/mp4"];
        for(const mimeType of mimeCandidates){
          try{recorder=new MediaRecorder(stream,{...recorderOptions,mimeType});break;}
          catch(error){recorderErrors.push(error instanceof Error?error.message:String(error));}
        }
      }
      if(!recorder)throw new Error("هذا المتصفح لا يدعم تسجيل الفيديو بصيغة متوافقة. جرّب فتح LIVORA في إصدار أحدث من Pi Browser.");
      const chunks:Blob[]=[];
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      const done=new Promise<Blob>(resolve=>recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType||"video/webm"})));
      let lastDraw=0;const draw=(now=0)=>{if(video.ended||video.paused)return;if(now-lastDraw>=1000/24){lastDraw=now;ctx.fillStyle="#050708";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.filter=`${filterCss} brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;const scale=Math.max(canvas.width/video.videoWidth,canvas.height/video.videoHeight);const w=video.videoWidth*scale,h=video.videoHeight*scale;ctx.drawImage(video,(canvas.width-w)/2,(canvas.height-h)/2,w,h);ctx.filter="none";if(text){const previewWidth=video.parentElement?.clientWidth||video.clientWidth||canvas.width;const textScale=canvas.width/Math.max(1,previewWidth);const textSize=fontSize*textScale;const tx=canvas.width*textX/100;const ty=canvas.height*textY/100;ctx.font=`bold ${textSize}px sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";if(textBg){const measured=ctx.measureText(text).width;const padX=textSize*.35;const boxH=textSize*1.5;ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillRect(Math.max(0,Math.min(canvas.width-(measured+padX*2),tx-measured/2-padX)),Math.max(0,Math.min(canvas.height-boxH,ty-boxH/2)),Math.min(canvas.width,measured+padX*2),boxH);}ctx.fillStyle=textColor;ctx.fillText(text,tx,ty,canvas.width*.9);}}requestAnimationFrame(draw);};
      video.currentTime=selectedClip.start;await new Promise<void>(resolve=>{video.onseeked=()=>resolve();});recorder.start();for(const element of exportAudioElements){if(element.src===audioUrl){element.currentTime=audioStart;}else{element.currentTime=0;}await element.play();}await video.play();draw();await new Promise<void>(resolve=>{const finish=()=>{video.removeEventListener("timeupdate",checkEnd);video.removeEventListener("ended",finish);setExportRemaining(0);resolve();};const checkEnd=()=>{const remaining=Math.max(0,Math.ceil(clipEnd-video.currentTime));setExportRemaining(remaining);setExportProgress(Math.min(100,Math.max(0,Math.round((video.currentTime-selectedClip.start)/clipLength*100))));if(video.currentTime>=clipEnd)finish();};video.addEventListener("timeupdate",checkEnd);video.addEventListener("ended",finish,{once:true});checkEnd();});recorder.stop();const blob=await done;exportAudioElements.forEach(element=>{element.pause();element.removeAttribute("src");element.load();});if(exportAudioContext)await exportAudioContext.close();stream.getTracks().forEach(track=>track.stop());canvasStream.getTracks().forEach(track=>track.stop());mediaStream?.getTracks().forEach(track=>track.stop());const mime=blob.type||recorder.mimeType||"video/webm";const extension=mime.includes("mp4")?"mp4":"webm";const fileName=`LIVORA-video.${extension}`;const exportedFile=new File([blob],fileName,{type:mime});if(sendToStory&&onUseAsStory){onUseAsStory(exportedFile);notify("تم تجهيز الفيديو لإضافته إلى قصتك.");}else{setExportFileName(fileName);setExportFile(exportedFile);setExportUrl(old=>{if(old)URL.revokeObjectURL(old);return URL.createObjectURL(blob);});notify("تم تجهيز الفيديو. اضغط تنزيل الفيديو ثم اختر حفظ في الملفات.");}video.pause();setPlaying(false);
    }catch(error){notify(error instanceof Error?error.message:"تعذر تصدير المعاينة على هذا الجهاز");}finally{exportAudioElements.forEach(element=>{element.pause();});if(exportAudioContext&&exportAudioContext.state!=="closed")void exportAudioContext.close();setExporting(false);}
  };
  const filterCss=filter==="mono"?`grayscale(${filterStrength/100})`:filter==="warm"?`sepia(${filterStrength/100})`:filter==="vivid"?`saturate(${1+filterStrength/100})`:filter==="cinema"?`contrast(${1+filterStrength/500}) saturate(.85)`:"none";
  return <div className="ve-shell" dir={rtl?"rtl":"ltr"}>
    <header className="ve-header">
      <button className="ve-header-icon" type="button" onClick={onClose} aria-label="إغلاق المحرر" title="إغلاق المحرر"><ArrowRight size={20}/></button>
      <div className="ve-brand">
        <span className="ve-brand-mark"><Film size={18}/></span>
        <div><b>{editorLabels[1]}</b><small>{editorLabels[2]}</small></div>
      </div>
      <button className="ve-header-icon ve-project-save" type="button" onClick={saveProject} title="حفظ المشروع" aria-label="حفظ المشروع"><Save size={19}/></button>
    </header>

    <main className="ve-workspace">
      <section className="ve-stage-card">
        <div className="ve-stage-topline">
          <span><span className="ve-live-dot"/>{selectedClip?editorLabels[4]:editorLabels[3]}</span>
          <span className="ve-stage-ratio">{ratio}</span>
        </div>
        <div className="ve-preview-wrap">
          <div className="ve-preview" style={{background:background==="white"?"#fff":background==="black"?"#000":"#101713",aspectRatio:ratio==="9:16"?"9 / 16":ratio==="1:1"?"1 / 1":ratio==="4:5"?"4 / 5":"16 / 9"}}>
            {selectedClip?.file.type.startsWith("video/")?<video ref={videoRef} src={selectedClip.url} muted={videoMuted} playsInline controls={false} onLoadedMetadata={e=>{const media=e.currentTarget;const clipId=selectedClip.id;const initial=media.duration;const seekableEnd=media.seekable.length?media.seekable.end(media.seekable.length-1):0;const known=Number.isFinite(initial)&&initial>0?initial:(Number.isFinite(seekableEnd)&&seekableEnd>0?seekableEnd:0);if(known>0){updateClip(clipId,{duration:known,end:known});return;}if(initial===Infinity){const probe=document.createElement("video");probe.preload="auto";probe.muted=true;probe.playsInline=true;probe.playbackRate=8;probe.src=selectedClip.url;let finished=false;const finish=(duration:number)=>{if(finished||!Number.isFinite(duration)||duration<=0)return;finished=true;updateClip(clipId,{duration,end:duration});probe.pause();probe.removeAttribute("src");probe.load();};probe.onloadedmetadata=()=>{if(Number.isFinite(probe.duration)&&probe.duration>0){finish(probe.duration);return;}void probe.play().catch(()=>{try{probe.currentTime=Number.MAX_SAFE_INTEGER;}catch{}});};probe.ontimeupdate=()=>{if(Number.isFinite(probe.duration)&&probe.duration>0)finish(probe.duration);};probe.onended=()=>finish(probe.currentTime);probe.onerror=()=>{probe.pause();probe.removeAttribute("src");};try{media.currentTime=0;}catch{}}}} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} style={{filter:`${filterCss} brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`}}/>:selectedClip?<img src={selectedClip.url} alt="معاينة المقطع"/>:<div className="ve-empty"><span className="ve-empty-icon"><Film size={34}/></span><b>{editorLabels[5]}</b><span>{editorLabels[6]}</span><label className="ve-add-main"><Plus size={18}/> {editorLabels[7]}<input type="file" accept="video/*,image/*" multiple onChange={e=>addFiles(e.target.files)}/></label></div>}
            {text&&<div className="ve-text-overlay" onPointerDown={startTextDrag} onPointerMove={moveTextDrag} onPointerUp={endTextDrag} onPointerCancel={endTextDrag} style={{left:`${textX}%`,top:`${textY}%`,transform:"translate(-50%,-50%)",touchAction:"none",cursor:"move",userSelect:"none",color:textColor,fontSize:fontSize,background:textBg?"rgba(0,0,0,.55)":"transparent"}}>{text}</div>}
            {overlayUrl&&<img className="ve-overlay-image" src={overlayUrl} style={{opacity:overlayOpacity/100}} alt="طبقة الصورة"/>}
          </div>
        </div>
        <div className="ve-stage-controls">
          <button className="ve-play-button" type="button" onClick={()=>{if(videoRef.current){if(playing)videoRef.current.pause();else void videoRef.current.play();}}} aria-label={playing?tr("إيقاف"):"تشغيل"}>{playing?<Pause size={20}/>:<Play size={20}/>}</button>
          <div className="ve-stage-file"><b>{selectedClip?selectedClip.name:editorLabels[8]}</b><small>{selectedClip?formatTime(selectedClip.duration):editorLabels[9]}</small></div>
          <span className="ve-stage-duration">{totalDuration.toFixed(1)} <small>{editorLabels[10]}</small></span>
          <button type="button" onClick={splitClip} disabled={!selectedClip} title="تقسيم المقطع" aria-label="تقسيم المقطع"><Split size={18}/></button>
          <button type="button" onClick={duplicateClip} disabled={!selectedClip} title="تكرار المقطع" aria-label="تكرار المقطع"><Copy size={18}/></button>
          <button type="button" onClick={()=>selectedClip&&removeClip(selectedClip.id)} disabled={!selectedClip} title="حذف المقطع" aria-label="حذف المقطع"><Trash2 size={18}/></button>
        </div>
      </section>

      {tool==="timeline"&&<section className="ve-timeline ve-timeline-page">
        <div className="ve-tool-page-header"><button type="button" onClick={()=>setTool(null)} aria-label={tr("رجوع")}><ArrowRight size={19}/></button><div><b>القص والخط الزمني</b><small>ترتيب المقاطع وتحديد الجزء المطلوب</small></div><span className="ve-page-mark"><Scissors size={18}/></span></div>
        <div className="ve-timeline-section-head"><div><b>الفيديوهات المضافة</b><small>اختر الفيديو الذي تريد قصّه</small></div><label className="ve-add-clip"><Plus size={16}/> إضافة فيديو<input type="file" accept="video/*,image/*" multiple onChange={e=>addFiles(e.target.files)}/></label></div>
        {clips.length>0?<div className="ve-track">{clips.map((clip,i)=><button type="button" key={clip.id} className={selected===clip.id?"selected":""} onClick={()=>setSelected(clip.id)}><span className="ve-clip-index">{String(i+1).padStart(2,"0")}</span><b>{clip.name}</b><small>{clip.duration?formatTime(clip.duration):"جارٍ التحميل..."}</small></button>)}</div>:<div className="ve-timeline-empty"><Film size={18}/><span>أضف فيديو أو صورة للبدء بالتحرير</span></div>}
        {selectedClip&&<div className="ve-clip-tools">
          <div className="ve-trim-editor">
            <div className="ve-trim-editor-head"><div><b><Scissors size={17}/> قص الفيديو</b><small>حرّك الدائرة اليسرى لبداية الفيديو، واليمنى لنهايته.</small></div><button type="button" onClick={()=>updateClip(selectedClip.id,{start:0,end:selectedClip.duration})}>إلغاء القص</button></div>
            <div className="ve-trim-track-wrap">
              <div className="ve-trim-track"><div className="ve-trim-track-fill" style={{left:`${selectedClip.duration?selectedClip.start/selectedClip.duration*100:0}%`,right:`${selectedClip.duration?100-(selectedClip.end||selectedClip.duration)/selectedClip.duration*100:0}%`}}/><span className="ve-trim-time start">{formatTime(selectedClip.start)}</span><span className="ve-trim-time end">{formatTime(selectedClip.end||selectedClip.duration)}</span></div>
              <div className="ve-trim-range-stack">
                <input aria-label="تحديد بداية الجزء" className="ve-trim-range ve-trim-range-start" type="range" min="0" max={Math.max(.1,(selectedClip.end||selectedClip.duration)-.1)} step=".1" value={Math.min(selectedClip.start,Math.max(0,(selectedClip.end||selectedClip.duration)-.1))} onChange={e=>updateClip(selectedClip.id,{start:Number(e.target.value)})}/>
                <input aria-label="تحديد نهاية الجزء" className="ve-trim-range ve-trim-range-end" type="range" min={Math.min(selectedClip.start+.1,selectedClip.duration||.1)} max={Math.max(selectedClip.duration,.1)} step=".1" value={selectedClip.end||selectedClip.duration||.1} onChange={e=>updateClip(selectedClip.id,{end:Number(e.target.value)})}/>
              </div>
            </div>
            <div className="ve-trim-values"><div><small>بداية الفيديو</small><strong>{formatTime(selectedClip.start)}</strong></div><div><small>نهاية الفيديو</small><strong>{formatTime(selectedClip.end||selectedClip.duration)}</strong></div></div>
            <div className="ve-trim-summary"><div><small>مدة الفيديو بعد القص</small><b>{formatTime(Math.max(0,(selectedClip.end||selectedClip.duration)-selectedClip.start))}</b></div><button type="button" onClick={previewTrim}><Play size={14}/> مشاهدة الجزء المحدد</button></div>
          </div>
          
        </div>}
      </section>}

      <nav className="ve-tool-dock" aria-label="أدوات تحرير الفيديو">{tools.map(item=>{const Icon=item.icon;return <button type="button" key={item.id} className={tool===item.id?"active":""} onClick={()=>setTool(current=>current===item.id?null:item.id)} aria-pressed={tool===item.id}><span className="ve-tool-icon"><Icon size={20}/></span><span>{toolLabels[item.id]}</span></button>;})}</nav>
      {tool&&tool!=="timeline"&&<section className="ve-panel ve-tool-page" role="dialog" aria-modal="true" aria-label={tools.find(item=>item.id===tool)?.label}>
        <div className="ve-tool-page-header"><button type="button" onClick={()=>setTool(null)} aria-label={tr("رجوع")}><ArrowRight size={19}/></button><div><b>{tools.find(item=>item.id===tool)?.label}</b><small>{tr("أدوات تحرير LIVORA")}</small></div><span className="ve-page-mark"><Film size={18}/></span></div>
         {tool==="audio"&&<div className="ve-audio-workspace">
          <div className="ve-audio-intro"><div className="ve-audio-intro-icon"><Music2 size={22}/></div><div><h3>{tr("استوديو الصوت")}</h3><p>{tr("أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.")}</p></div></div>
          <section className="ve-music-library">
            <div className="ve-music-library-head"><div><span className="ve-music-library-icon"><Music2 size={20}/></span><div><b>مكتبة LIVORA Music</b><small>استمع واختر موسيقى أضافها الفنانون والمستخدمون أصحاب الحقوق</small></div></div><button type="button" onClick={()=>void loadMusicLibrary()} aria-label="تحديث المكتبة">↻</button></div>
            <input className="ve-music-search" value={musicSearch} onChange={e=>setMusicSearch(e.target.value)} placeholder="ابحث باسم الأغنية أو الفنان..." aria-label="البحث في الموسيقى"/>
            <div className="ve-music-filters">
              <select aria-label="لغة الموسيقى" value={musicLanguage} onChange={e=>setMusicLanguage(e.target.value)}><option value="all">كل اللغات</option><option value="ar">عربي</option><option value="en">إنجليزي</option><option value="es">إسباني</option><option value="fr">فرنسي</option><option value="zh">صيني</option><option value="ja">ياباني</option><option value="pt">برتغالي</option><option value="ko">كوري</option><option value="tr">تركي</option><option value="und">غير محدد</option></select>
              <select aria-label="تصنيف الموسيقى" value={musicGenre} onChange={e=>setMusicGenre(e.target.value)}><option value="all">كل التصنيفات</option><option value="pop">بوب</option><option value="rock">روك</option><option value="classical">كلاسيكي</option><option value="electronic">إلكتروني</option><option value="hip-hop">هيب هوب</option><option value="traditional">تراثي</option><option value="instrumental">موسيقى آلية</option><option value="other">متنوع</option></select>
            </div>
            <div className="ve-music-track-list">
              {musicLibraryLoading?<p className="ve-music-empty">جارٍ تحميل المكتبة...</p>:musicTracks.filter(track=>(musicLanguage==="all"||track.language_code===musicLanguage)&&(musicGenre==="all"||track.genre===musicGenre)&&`${track.title} ${track.artist}`.toLowerCase().includes(musicSearch.trim().toLowerCase())).map(track=><div className="ve-music-track" key={track.id}><span className="ve-music-track-art"><Music2 size={18}/></span><span className="ve-music-track-info"><b>{track.title}</b><small>{track.artist} · {({ar:"عربي",en:"إنجليزي",es:"إسباني",fr:"فرنسي",zh:"صيني",ja:"ياباني",pt:"برتغالي",ko:"كوري",tr:"تركي",und:"غير محدد"} as Record<string,string>)[track.language_code]||"غير محدد"}{track.license_name?` · ${track.license_name}`:""}</small></span><button type="button" onClick={()=>chooseLibraryTrack(track)}>اختيار</button></div>)}
              {!musicLibraryLoading&&musicTracks.filter(track=>(musicLanguage==="all"||track.language_code===musicLanguage)&&(musicGenre==="all"||track.genre===musicGenre)&&`${track.title} ${track.artist}`.toLowerCase().includes(musicSearch.trim().toLowerCase())).length===0&&<p className="ve-music-empty">{musicTracks.length?"لا توجد نتائج مطابقة.":"المكتبة فارغة حالياً — أضف أول أغنية تملك حقوق استخدامها."}</p>}
            </div>
            <details className="ve-music-upload">
              <summary><Plus size={17}/> أضف أغنية إلى المكتبة</summary>
              <div className="ve-music-upload-fields">
                <input value={musicUploadTitle} onChange={e=>setMusicUploadTitle(e.target.value)} maxLength={120} placeholder="اسم الأغنية"/>
                <input value={musicUploadArtist} onChange={e=>setMusicUploadArtist(e.target.value)} maxLength={120} placeholder="اسم الفنان"/>
                <div className="ve-music-upload-row">
                  <select value={musicUploadLanguage} onChange={e=>setMusicUploadLanguage(e.target.value)} aria-label="لغة الأغنية"><option value="ar">عربي</option><option value="en">إنجليزي</option><option value="es">إسباني</option><option value="fr">فرنسي</option><option value="zh">صيني</option><option value="ja">ياباني</option><option value="pt">برتغالي</option><option value="ko">كوري</option><option value="tr">تركي</option><option value="und">غير محدد</option></select>
                  <select value={musicUploadGenre} onChange={e=>setMusicUploadGenre(e.target.value)} aria-label="تصنيف الأغنية"><option value="pop">بوب</option><option value="rock">روك</option><option value="classical">كلاسيكي</option><option value="electronic">إلكتروني</option><option value="hip-hop">هيب هوب</option><option value="traditional">تراثي</option><option value="instrumental">موسيقى آلية</option><option value="other">متنوع</option></select>
                </div>
                <input value={musicUploadLicense} onChange={e=>setMusicUploadLicense(e.target.value)} maxLength={100} placeholder="اسم الترخيص (مثلاً CC0 أو CC BY 4.0)"/>
                <input value={musicUploadLicenseUrl} onChange={e=>setMusicUploadLicenseUrl(e.target.value)} placeholder="رابط نص الترخيص"/>
                <input value={musicUploadSourceUrl} onChange={e=>setMusicUploadSourceUrl(e.target.value)} placeholder="رابط مصدر الأغنية (اختياري)"/>
                <input value={musicUploadAttribution} onChange={e=>setMusicUploadAttribution(e.target.value)} maxLength={500} placeholder="نص نسب العمل لصاحبه (إن لزم)"/>
                <input value={musicUploadSource} onChange={e=>setMusicUploadSource(e.target.value)} maxLength={160} placeholder="مصدر الملف أو اسم المكتبة"/>
                <label className="ve-music-file"><Music2 size={17}/><span>{musicUploadFile?.name||"اختر ملف MP3 أو WAV أو AAC"}</span><input type="file" accept="audio/mpeg,audio/mp4,audio/aac,audio/wav,audio/ogg,audio/webm" onChange={e=>setMusicUploadFile(e.target.files?.[0]||null)}/></label>
                <label className="ve-music-rights"><input type="checkbox" checked={musicRightsConfirmed} onChange={e=>setMusicRightsConfirmed(e.target.checked)}/> أؤكد أنني أملك حقوق هذا التسجيل أو إذناً واضحاً بنشره وتشغيله داخل LIVORA.</label>
                <button type="button" disabled={musicUploading} onClick={()=>void uploadMusicTrack()}>{musicUploading?"جارٍ الرفع...":"رفع الأغنية ونشرها بالمكتبة"}</button>
              </div>
            </details>
          </section>
          <div className="ve-audio-source-grid">
            <label className="ve-audio-source-card"><span className="ve-audio-source-icon"><Music2 size={20}/></span><b>{tr("إضافة موسيقى")}</b><small>{audioUrl?"تمت إضافة ملف موسيقي":tr("اختر ملفاً صوتياً من جهازك")}</small><input type="file" accept="audio/*" onChange={e=>{const f=e.target.files?.[0];if(f){setAudioUrl(URL.createObjectURL(f));setAudioDuration(0);setAudioStart(0);setAudioEnd(0);}}}/></label>
            <button className={`ve-audio-source-card ve-voice-record-card ${recording?"is-recording":voiceUrl?"has-recording":""}`} type="button" onClick={recording?stopVoice:startVoice}><span className="ve-audio-source-icon ve-voice-mic-icon">{recording?<span className="ve-voice-recording-bars"><i/><i/><i/></span>:<Mic size={23}/>}</span><span className="ve-voice-record-copy"><b>{recording?tr("إيقاف التسجيل"):voiceUrl?tr("إعادة تسجيل التعليق"):tr("تسجيل تعليق صوتي")}</b><small>{recording?tr("التسجيل جارٍ الآن — اضغط للإيقاف"):voiceUrl?tr("تم حفظ التسجيل ويمكنك إعادة تسجيله"):tr("سجّل صوتك ليظهر مع الفيديو")}</small></span><span className="ve-voice-record-action">{recording?tr("إيقاف"):voiceUrl?tr("إعادة"):tr("بدء التسجيل")}</span></button>
          </div>
          <button className={`ve-audio-original-toggle ${videoMuted?"is-muted":""}`} type="button" onClick={()=>setVideoMuted(v=>!v)}><span><Volume2 size={19}/><span><b>{tr("صوت الفيديو الأصلي")}</b><small>{videoMuted?tr("مكتوم أثناء التصدير"):tr("مفعّل أثناء التصدير")}</small></span></span><strong>{videoMuted?tr("تشغيل الصوت"):tr("كتم الصوت")}</strong></button>
          {audioUrl&&<div className="ve-audio-track-card"><div className="ve-audio-track-head"><div><b>{audioTrackTitle||tr("الموسيقى المضافة")}</b><small>{tr("استمع للملف وحدد الجزء المستخدم")}</small></div><span className="ve-audio-track-badge">{tr("موسيقى")}</span></div><audio ref={audioRef} src={audioUrl} preload="metadata" onLoadedMetadata={e=>{const duration=Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0;setAudioDuration(duration);setAudioStart(0);setAudioEnd(duration);}} onTimeUpdate={e=>{setMusicCurrentTime(e.currentTarget.currentTime);if(e.currentTarget.currentTime>=(audioEnd||audioDuration)&&musicPlaying){e.currentTarget.pause();setMusicPlaying(false);}}} onEnded={()=>setMusicPlaying(false)} style={{display:"none"}}/><div className="ve-custom-audio-player"><button type="button" className="ve-audio-play" onClick={()=>{const el=audioRef.current;if(!el)return;if(musicPlaying){el.pause();setMusicPlaying(false);}else{if(el.currentTime<(audioStart)||el.currentTime>=(audioEnd||audioDuration))el.currentTime=audioStart;void el.play().then(()=>setMusicPlaying(true)).catch(()=>notify("تعذر تشغيل الملف الصوتي."));}}} aria-label={musicPlaying?"إيقاف الموسيقى":"تشغيل الموسيقى"}>{musicPlaying?<Pause size={18}/>:<Play size={18}/>}</button><div className="ve-audio-player-main"><div className="ve-audio-player-time"><b>{formatTime(musicCurrentTime)}</b><span>{formatTime(audioDuration)}</span></div><input aria-label="موضع تشغيل الموسيقى" type="range" min="0" max={Math.max(.1,audioDuration)} step=".1" value={Math.min(musicCurrentTime,audioDuration||0)} onChange={e=>{const el=audioRef.current;if(el){el.currentTime=Number(e.target.value);setMusicCurrentTime(el.currentTime);}}}/></div><span className="ve-audio-player-tag">{tr("معاينة")}</span></div><div className="ve-audio-track-meta"><span>{tr("مدة الملف")}</span><b>{formatTime(audioDuration)}</b></div></div>}
          {voiceUrl&&<div className="ve-audio-track-card"><div className="ve-audio-track-head"><div><b>{tr("التعليق الصوتي")}</b><small>{tr("التسجيل الذي أضفته للمشروع")}</small></div><span className="ve-audio-track-badge">{tr("صوتك")}</span></div><audio ref={voiceAudioRef} src={voiceUrl} preload="metadata" onLoadedMetadata={e=>setVoiceDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)} onTimeUpdate={e=>setVoiceCurrentTime(e.currentTarget.currentTime)} onEnded={()=>setVoicePlaying(false)} style={{display:"none"}}/><div className="ve-custom-audio-player"><button type="button" className="ve-audio-play" onClick={()=>{const el=voiceAudioRef.current;if(!el)return;if(voicePlaying){el.pause();setVoicePlaying(false);}else{void el.play().then(()=>setVoicePlaying(true)).catch(()=>notify("تعذر تشغيل التعليق الصوتي."));}}} aria-label={voicePlaying?"إيقاف التعليق":"تشغيل التعليق"}>{voicePlaying?<Pause size={18}/>:<Play size={18}/>}</button><div className="ve-audio-player-main"><div className="ve-audio-player-time"><b>{formatTime(voiceCurrentTime)}</b><span>{formatTime(voiceDuration)}</span></div><input aria-label="موضع تشغيل التعليق الصوتي" type="range" min="0" max={Math.max(.1,voiceDuration)} step=".1" value={Math.min(voiceCurrentTime,voiceDuration||0)} onChange={e=>{const el=voiceAudioRef.current;if(el){el.currentTime=Number(e.target.value);setVoiceCurrentTime(el.currentTime);}}}/></div><span className="ve-audio-player-tag">{tr("معاينة")}</span></div></div>}
          {audioUrl&&<div className="ve-audio-trim"><div className="ve-audio-trim-heading"><div><b>{tr("تحديد جزء الموسيقى")}</b><small>{tr("حرّك المؤشرين لاختيار بداية ونهاية المقطع")}</small></div><span className="ve-audio-trim-duration">{formatTime(Math.max(0,(audioEnd||audioDuration)-audioStart))}</span></div><div className="ve-audio-trim-step"><div className="ve-audio-trim-label"><b>{tr("بداية المقطع")}</b><strong>{formatTime(audioStart)}</strong></div><input aria-label="بداية الجزء الموسيقي" type="range" min="0" max={Math.max(.1,audioDuration)} step=".1" value={Math.min(audioStart,Math.max(.1,audioDuration))} onChange={e=>setAudioStart(Math.min(Number(e.target.value),Math.max(0,(audioEnd||audioDuration)-.1)))}/></div><div className="ve-audio-trim-step"><div className="ve-audio-trim-label"><b>{tr("نهاية المقطع")}</b><strong>{formatTime(audioEnd||audioDuration)}</strong></div><input aria-label="نهاية الجزء الموسيقي" type="range" min={Math.min(audioStart+.1,audioDuration||.1)} max={Math.max(audioDuration,.1)} step=".1" value={audioEnd||audioDuration||.1} onChange={e=>setAudioEnd(Math.max(audioStart+.1,Number(e.target.value)))}/></div><div className="ve-audio-trim-footer"><span>{tr("الجزء المحدد")} <b>{formatTime(Math.max(0,(audioEnd||audioDuration)-audioStart))}</b></span><button type="button" onClick={()=>{setAudioStart(0);setAudioEnd(audioDuration);}}>{tr("إعادة ضبط التحديد")}</button></div></div>}
          <div className="ve-audio-settings"><div className="ve-audio-settings-title"><b>{tr("إعدادات الموسيقى")}</b><small>{tr("اضبط مستوى الصوت ونعومة البداية والنهاية")}</small></div><label><span>{tr("مستوى صوت الموسيقى")} <b>{audioVolume}%</b></span><input type="range" min="0" max="100" value={audioVolume} onChange={e=>setAudioVolume(Number(e.target.value))}/></label><label><span>{tr("تلاشي الدخول")} <b>{fadeIn} ث</b></span><input type="range" min="0" max="10" value={fadeIn} onChange={e=>setFadeIn(Number(e.target.value))}/></label><label><span>{tr("تلاشي الخروج")} <b>{fadeOut} ث</b></span><input type="range" min="0" max="10" value={fadeOut} onChange={e=>setFadeOut(Number(e.target.value))}/></label></div>
          <p className="ve-audio-note">{tr("ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.")}</p>
         </div>}
        {tool==="text"&&<><h3><Type/> {tr("النصوص والترجمة")}</h3><input value={text} onChange={e=>setText(e.target.value)} placeholder={tr("اكتب النص هنا")}/><label>{tr("حجم النص — اسحب النص داخل الفيديو لتحريكه")}<input type="range" min="14" max="100" value={fontSize} onChange={e=>setFontSize(Number(e.target.value))}/></label><div className="ve-actions"><button type="button" onClick={()=>{setTextX(50);setTextY(50);}}>{tr("إرجاع النص للوسط")}</button><span className="ve-position-hint">{tr("اسحب النص بإصبعك لتغيير مكانه")}</span></div><div className="ve-actions">{["#ffffff","#44dfa0","#ffd166","#ff6b6b","#69b7ff"].map(c=><button type="button" key={c} aria-label={`اختيار لون النص ${c}`} title={c} style={{background:c,color:"transparent",fontSize:0,width:42,height:42,minWidth:42,padding:0,borderRadius:12,border:textColor===c?"3px solid #eafff1":"2px solid #ffffff30",boxShadow:textColor===c?"0 0 0 2px #48d99555":"none"}} onClick={()=>setTextColor(c)}>{""}</button>)}<button type="button" onClick={()=>setTextBg(v=>!v)}>{tr("خلفية النص")}</button></div><button type="button" onClick={()=>notify("الترجمة التلقائية تحتاج خدمة تحويل كلام إلى نص.")}><Captions/> {tr("ترجمة تلقائية")}</button><small>الخط واللون والحجم والخلفية تعمل في المعاينة والتصدير التجريبي؛ الحركات والقوالب المتقدمة مرحلة لاحقة.</small></>}
        {tool==="overlay"&&<><h3><Layers/> {tr("التراكب")}</h3><label><ImagePlus/> {tr("إضافة صورة فوق الفيديو")}<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f){setOverlayUrl(URL.createObjectURL(f));}}}/></label><label>{tr("الشفافية")}<input type="range" min="0" max="100" value={overlayOpacity} onChange={e=>setOverlayOpacity(Number(e.target.value))}/></label><small>تحريك وتدوير التراكب وأنماط الدمج وإزالة الخلفية والأقنعة تحتاج طبقة تركيب متقدمة.</small></>}
        {tool==="filter"&&<><h3><Sparkles/> {tr("الفلاتر")}</h3><div className="ve-actions">{[{id:"none",name:tr("أصلي")},{id:"warm",name:tr("دافئ")},{id:"mono",name:tr("أبيض وأسود")},{id:"vivid",name:tr("حيوي")},{id:"cinema",name:tr("سينمائي")}].map(f=><button type="button" className={filter===f.id?"active":""} key={f.id} onClick={()=>setFilter(f.id)}>{f.name}</button>)}</div><label>{tr("شدة الفلتر")}<input type="range" min="0" max="100" value={filterStrength} onChange={e=>setFilterStrength(Number(e.target.value))}/></label><small>المعاينة المباشرة متاحة؛ تطبيق الفلتر على كل المقاطع أثناء التصدير قيد التطوير.</small></>}
        {tool==="adjust"&&<><h3><SlidersHorizontal/> {tr("ضبط الصورة")}</h3>{[[tr("السطوع"),brightness,setBrightness],[tr("التباين"),contrast,setContrast],[tr("التشبع"),saturation,setSaturation]].map(([label,value,setter]:any)=><label key={label}>{label}<input type="range" min="0" max="200" value={value} onChange={e=>setter(Number(e.target.value))}/></label>)}<button type="button" onClick={()=>{setBrightness(100);setContrast(100);setSaturation(100);setFilter("none");}}>{tr("إعادة ضبط")}</button><small>التعريض والحرارة والحدة والظلال والإضاءات والحبيبات ستضاف في مرحلة ضبط متقدمة.</small></>}
        {tool==="ratio"&&<><h3><Crop/> {tr("أبعاد الفيديو والخلفية")}</h3><div className="ve-actions">{["9:16","1:1","4:5","16:9"].map(r=><button type="button" key={r} className={ratio===r?"active":""} onClick={()=>setRatio(r)}>{r}</button>)}</div><div className="ve-actions">{["blur","black","white"].map(v=><button type="button" key={v} className={background===v?"active":""} onClick={()=>setBackground(v)}>{v==="blur"?tr("تمويه"):v==="black"?tr("أسود"):tr("أبيض")}</button>)}</div><small>التكبير والتحريك داخل الإطار متاحان ضمن إعدادات المقطع لاحقاً.</small></>}
      </section>}
    </main>

    {(downloadStatus==="uploading"||downloadStatus==="starting"||downloadStatus==="done"||downloadStatus==="error")&&<div className={`ve-download-progress-panel ${downloadStatus}`} aria-live="polite"><div className="ve-download-progress-head"><span><i className="ve-export-live-dot"/>{downloadStatus==="uploading"?"جارٍ حفظ الفيديو":downloadStatus==="starting"?"اكتمل الرفع — جارٍ تجهيز التنزيل":downloadStatus==="done"?"تم حفظ الفيديو بنجاح":"تعذّر حفظ الفيديو"}</span>{downloadStatus==="uploading"&&<strong>{downloadRemaining!==null?<>متبقي تقريباً <b dir="ltr">{Math.floor(downloadRemaining/60).toString().padStart(2,"0")}:{(downloadRemaining%60).toString().padStart(2,"0")}</b></>:"حساب الوقت المتبقي..."}</strong>}{(downloadStatus==="done"||downloadStatus==="error")&&<button type="button" onClick={()=>setDownloadStatus("idle")} aria-label="إغلاق">×</button>}</div><div className="ve-export-progress-track"><span style={{width:`${downloadStatus==="done"||downloadStatus==="starting"?100:downloadProgress??0}%`}}/></div><small>{downloadStatus==="uploading"?`${downloadProgress??0}% مكتمل — رفع الفيديو إلى التخزين`:downloadStatus==="starting"?"100% — تجهيز رابط التنزيل":downloadStatus==="done"?"100% — أصبح الفيديو جاهزاً للتنزيل":"حاول الحفظ مرة أخرى."}</small></div>}
    <footer className={`ve-footer${exporting?" is-exporting":""}`}>
      {exporting&&<div className="ve-export-progress"><div className="ve-export-progress-head"><span><i className="ve-export-live-dot"/> جارٍ تصدير الفيديو</span><strong>متبقي تقريباً <b dir="ltr">{Math.floor(exportRemaining/60).toString().padStart(2,"0")}:{(exportRemaining%60).toString().padStart(2,"0")}</b></strong></div><div className="ve-export-progress-track"><span style={{width:`${exportProgress}%`}}/></div><small>{exportProgress}% مكتمل</small></div>}
      <div className="ve-download-wrap"><button className="ve-download" type="button" disabled={!exportUrl||downloadStatus==="uploading"||downloadStatus==="starting"} onClick={downloadExport}><Save size={17}/> {editorLabels[20]}</button><span className={`ve-download-status ${downloadStatus}`} aria-live="polite">{downloadStatus==="uploading"?`${downloadProgress??0}%`:downloadStatus==="starting"?"...":downloadStatus==="done"?(language==="ar"?"تم":language==="es"?"Hecho":"Done"):editorLabels[22]}</span></div>
      <button className="ve-save" type="button" onClick={saveProject}><Save size={16}/> {editorLabels[21]}</button>
      {exportFile && onPublishAsReel && <button className="ve-publish-reel" type="button" onClick={() => onPublishAsReel(exportFile)}><Film size={16}/> {language === "ar" ? "نشر كريلز" : "Publish as Reel"}</button>}
      <button className="ve-next" type="button" disabled={!clips.length||exporting} onClick={()=>void exportPreview()}>{exporting?editorLabels[19]:editorLabels[18]}<ArrowLeft size={16}/></button>
      {onUseAsStory&&<button className="ve-story" type="button" disabled={!clips.length} onClick={()=>void exportPreview(true)}>{editorLabels[23]}</button>}
    </footer>
    {toast&&<div className="ve-toast">{toast}</div>}
  </div>;
}
