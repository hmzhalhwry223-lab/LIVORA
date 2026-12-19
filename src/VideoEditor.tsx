import "./VideoEditor.css";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Input, ALL_FORMATS, BlobSource, VideoSampleSink, AudioBufferSink, Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, Quality } from "mediabunny";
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
  { id: "timeline", label: "قص الفيديو", icon: Scissors },
  { id: "audio", label: "الصوت", icon: Music2 },
  { id: "text", label: "نص", icon: Type },
  { id: "ratio", label: "الأبعاد", icon: Crop }
];

export default function VideoEditor({ onClose, onUseAsStory, onPublishAsReel, language = "ar" }: Props) {
  const editorLabels = ({"ar":["rtl","استوديو LIVORA","محرر الفيديو الاحترافي","مساحة العمل","معاينة المشروع","ابدأ مشروعك الإبداعي","أضف مقطع فيديو أو صورًا وابدأ التحرير","إضافة ملفات","لم تتم إضافة مقاطع","MP4 · MOV · صور","ث","القص والخط الزمني","الصوت","نصوص","تراكب","فلترة","تعديل","النسبة","تصدير الفيديو","جارٍ التصدير","حفظ الفيديو","حفظ المشروع","جاهز","نشر كقصة"],"en":["ltr","LIVORA Studio","Professional Video Editor","Workspace","Project preview","Start your creative project","Add a video clip or photos to start editing","Add files","No clips added","MP4 · MOV · Images","sec","Trim & timeline","Audio","Text","Overlay","Filters","Adjust","Ratio","Export video","Exporting…","Save video","Save project","Ready","Publish as story"],"es":["ltr","Estudio LIVORA","Editor de vídeo profesional","Espacio de trabajo","Vista previa del proyecto","Empieza tu proyecto creativo","Añade un vídeo o fotos para empezar a editar","Añadir archivos","No hay clips añadidos","MP4 · MOV · Imágenes","s","Recorte y línea de tiempo","Audio","Texto","Superposición","Filtros","Ajustes","Formato","Exportar vídeo","Exportando…","Guardar vídeo","Guardar proyecto","Listo","Publicar como historia"],"fr":["ltr","Studio LIVORA","Éditeur vidéo professionnel","Espace de travail","Aperçu du projet","Commencez votre projet créatif","Ajoutez une vidéo ou des photos pour commencer","Ajouter des fichiers","Aucun clip ajouté","MP4 · MOV · Images","s","Découpage et timeline","Audio","Texte","Superposition","Filtres","Réglages","Format","Exporter la vidéo","Exportation…","Enregistrer la vidéo","Enregistrer le projet","Prêt","Utiliser en story"],"zh":["ltr","LIVORA 工作室","专业视频编辑器","工作区","项目预览","开始你的创意项目","添加视频片段或照片以开始编辑","添加文件","尚未添加片段","MP4 · MOV · 图片","秒","剪辑与时间轴","音频","文字","叠加","滤镜","调整","比例","导出视频","正在导出…","保存视频","保存项目","就绪","发布为快拍"],"ja":["ltr","LIVORA スタジオ","プロ動画エディター","ワークスペース","プロジェクトプレビュー","クリエイティブな制作を始めましょう","動画または写真を追加して編集を開始","ファイルを追加","クリップはまだありません","MP4 · MOV · 画像","秒","トリミングとタイムライン","音声","テキスト","オーバーレイ","フィルター","調整","比率","動画を書き出す","書き出し中…","動画を保存","プロジェクトを保存","準備完了","ストーリーに使用"],"pt":["ltr","Estúdio LIVORA","Editor de vídeo profissional","Área de trabalho","Prévia do projeto","Comece seu projeto criativo","Adicione um vídeo ou fotos para começar a editar","Adicionar arquivos","Nenhum clipe adicionado","MP4 · MOV · Imagens","s","Corte e linha do tempo","Áudio","Texto","Sobreposição","Filtros","Ajustes","Proporção","Exportar vídeo","Exportando…","Salvar vídeo","Salvar projeto","Pronto","Publicar como story"],"ko":["ltr","LIVORA 스튜디오","전문 동영상 편집기","작업 공간","프로젝트 미리보기","창작 프로젝트 시작하기","편집을 시작하려면 동영상이나 사진을 추가하세요","파일 추가","추가된 클립 없음","MP4 · MOV · 이미지","초","자르기 및 타임라인","오디오","텍스트","오버레이","필터","조정","비율","동영상 내보내기","내보내는 중…","동영상 저장","프로젝트 저장","준비됨","스토리로 사용"],"tr":["ltr","LIVORA Stüdyosu","Profesyonel Video Düzenleyici","Çalışma alanı","Proje önizlemesi","Yaratıcı projenize başlayın","Düzenlemeye başlamak için video veya fotoğraf ekleyin","Dosya ekle","Henüz klip eklenmedi","MP4 · MOV · Görseller","sn","Kesme ve zaman çizelgesi","Ses","Metin","Kaplama","Filtreler","Ayarla","Oran","Videoyu dışa aktar","Dışa aktarılıyor…","Videoyu kaydet","Projeyi kaydet","Hazır","Hikâye olarak paylaş"]} as Record<string,string[]>)[language] || ({"ar":["rtl","استوديو LIVORA","محرر الفيديو الاحترافي","مساحة العمل","معاينة المشروع","ابدأ مشروعك الإبداعي","أضف مقطع فيديو أو صورًا وابدأ التحرير","إضافة ملفات","لم تتم إضافة مقاطع","MP4 · MOV · صور","ث","القص والخط الزمني","الصوت","نصوص","تراكب","فلترة","تعديل","النسبة","تصدير الفيديو","جارٍ التصدير","حفظ الفيديو","حفظ المشروع","جاهز","استخدام كقصة"],"en":["ltr","LIVORA Studio","Professional Video Editor","Workspace","Project preview","Start your creative project","Add a video clip or photos to start editing","Add files","No clips added","MP4 · MOV · Images","sec","Trim & timeline","Audio","Text","Overlay","Filters","Adjust","Ratio","Export video","Exporting…","Save video","Save project","Ready","Use as story"],"es":["ltr","Estudio LIVORA","Editor de vídeo profesional","Espacio de trabajo","Vista previa del proyecto","Empieza tu proyecto creativo","Añade un vídeo o fotos para empezar a editar","Añadir archivos","No hay clips añadidos","MP4 · MOV · Imágenes","s","Recorte y línea de tiempo","Audio","Texto","Superposición","Filtros","Ajustes","Formato","Exportar vídeo","Exportando…","Guardar vídeo","Guardar proyecto","Listo","Usar como historia"],"fr":["ltr","Studio LIVORA","Éditeur vidéo professionnel","Espace de travail","Aperçu du projet","Commencez votre projet créatif","Ajoutez une vidéo ou des photos pour commencer","Ajouter des fichiers","Aucun clip ajouté","MP4 · MOV · Images","s","Découpage et timeline","Audio","Texte","Superposition","Filtres","Réglages","Format","Exporter la vidéo","Exportation…","Enregistrer la vidéo","Enregistrer le projet","Prêt","Utiliser en story"],"zh":["ltr","LIVORA 工作室","专业视频编辑器","工作区","项目预览","开始你的创意项目","添加视频片段或照片以开始编辑","添加文件","尚未添加片段","MP4 · MOV · 图片","秒","剪辑与时间轴","音频","文字","叠加","滤镜","调整","比例","导出视频","正在导出…","保存视频","保存项目","就绪","用作快拍"],"ja":["ltr","LIVORA スタジオ","プロ動画エディター","ワークスペース","プロジェクトプレビュー","クリエイティブな制作を始めましょう","動画または写真を追加して編集を開始","ファイルを追加","クリップはまだありません","MP4 · MOV · 画像","秒","トリミングとタイムライン","音声","テキスト","オーバーレイ","フィルター","調整","比率","動画を書き出す","書き出し中…","動画を保存","プロジェクトを保存","準備完了","ストーリーに使用"],"pt":["ltr","Estúdio LIVORA","Editor de vídeo profissional","Área de trabalho","Prévia do projeto","Comece seu projeto criativo","Adicione um vídeo ou fotos para começar a editar","Adicionar arquivos","Nenhum clipe adicionado","MP4 · MOV · Imagens","s","Corte e linha do tempo","Áudio","Texto","Sobreposição","Filtros","Ajustes","Proporção","Exportar vídeo","Exportando…","Salvar vídeo","Salvar projeto","Pronto","Usar como story"],"ko":["ltr","LIVORA 스튜디오","전문 동영상 편집기","작업 공간","프로젝트 미리보기","창작 프로젝트 시작하기","편집을 시작하려면 동영상이나 사진을 추가하세요","파일 추가","추가된 클립 없음","MP4 · MOV · 이미지","초","자르기 및 타임라인","오디오","텍스트","오버레이","필터","조정","비율","동영상 내보내기","내보내는 중…","동영상 저장","프로젝트 저장","준비됨","스토리로 사용"],"tr":["ltr","LIVORA Stüdyosu","Profesyonel Video Düzenleyici","Çalışma alanı","Proje önizlemesi","Yaratıcı projenize başlayın","Düzenlemeye başlamak için video veya fotoğraf ekleyin","Dosya ekle","Henüz klip eklenmedi","MP4 · MOV · Görseller","sn","Kesme ve zaman çizelgesi","Ses","Metin","Kaplama","Filtreler","Ayarla","Oran","Videoyu dışa aktar","Dışa aktarılıyor…","Videoyu kaydet","Projeyi kaydet","Hazır","Hikâye olarak kullan"]} as Record<string,string[]>).ar;
  const rtl = editorLabels[0] === "rtl";
  const toolLabels:Record<Tool,string>={timeline:(language==="ar"?"قص الفيديو":editorLabels[11]),audio:editorLabels[12],text:editorLabels[13],overlay:editorLabels[14],filter:editorLabels[15],adjust:editorLabels[16],ratio:editorLabels[17]};
  const panelTranslations = {"en":{"رجوع":"Back","أدوات تحرير LIVORA":"LIVORA editing tools","استوديو الصوت":"Audio studio","أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.":"Add music and voiceover, then adjust them before export.","إضافة موسيقى":"Add music","اختر ملفاً صوتياً من جهازك":"Choose an audio file from your device","إيقاف التسجيل":"Stop recording","إعادة تسجيل التعليق":"Record voiceover again","تسجيل تعليق صوتي":"Record voiceover","التسجيل جارٍ الآن — اضغط للإيقاف":"Recording in progress — tap to stop","تم حفظ التسجيل ويمكنك إعادة تسجيله":"Recording saved. You can record again.","سجّل صوتك ليظهر مع الفيديو":"Record your voice to add it to the video","إيقاف":"Stop","إعادة":"Again","بدء التسجيل":"Start recording","صوت الفيديو الأصلي":"Original video audio","مكتوم أثناء التصدير":"Muted during export","مفعّل أثناء التصدير":"Enabled during export","تشغيل الصوت":"Turn sound on","كتم الصوت":"Mute sound","الموسيقى المضافة":"Added music","استمع للملف وحدد الجزء المستخدم":"Listen and choose the section to use","موسيقى":"Music","معاينة":"Preview","مدة الملف":"File duration","التعليق الصوتي":"Voiceover","التسجيل الذي أضفته للمشروع":"Recording added to this project","صوتك":"Your voice","تحديد جزء الموسيقى":"Select music section","حرّك المؤشرين لاختيار بداية ونهاية المقطع":"Move the handles to choose the start and end","بداية المقطع":"Start","نهاية المقطع":"End","الجزء المحدد":"Selected section","إعادة ضبط التحديد":"Reset selection","إعدادات الموسيقى":"Music settings","اضبط مستوى الصوت ونعومة البداية والنهاية":"Adjust volume and fade in/out","مستوى صوت الموسيقى":"Music volume","تلاشي الدخول":"Fade in","تلاشي الخروج":"Fade out","ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.":"Music and voiceover will be included in the exported video.","النصوص والترجمة":"Text & captions","اكتب النص هنا":"Type your text here","حجم النص — اسحب النص داخل الفيديو لتحريكه":"Text size — drag the text on the video to move it","إرجاع النص للوسط":"Center text","اسحب النص بإصبعك لتغيير مكانه":"Drag the text with your finger to reposition it","خلفية النص":"Text background","ترجمة تلقائية":"Auto captions","التراكب":"Overlay","إضافة صورة فوق الفيديو":"Add image over video","الشفافية":"Opacity","الفلاتر":"Filters","أصلي":"Original","دافئ":"Warm","أبيض وأسود":"Black & white","حيوي":"Vivid","سينمائي":"Cinematic","شدة الفلتر":"Filter strength","ضبط الصورة":"Image adjustments","السطوع":"Brightness","التباين":"Contrast","التشبع":"Saturation","إعادة ضبط":"Reset","أبعاد الفيديو والخلفية":"Video ratio & background","تمويه":"Blur","أسود":"Black","أبيض":"White"},"es":{"رجوع":"Volver","أدوات تحرير LIVORA":"Herramientas de edición LIVORA","استوديو الصوت":"Estudio de audio","أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.":"Añade música y voz en off y ajústalas antes de exportar.","إضافة موسيقى":"Añadir música","اختر ملفاً صوتياً من جهازك":"Elige un archivo de audio de tu dispositivo","إيقاف التسجيل":"Detener grabación","إعادة تسجيل التعليق":"Grabar voz de nuevo","تسجيل تعليق صوتي":"Grabar voz en off","التسجيل جارٍ الآن — اضغط للإيقاف":"Grabando — pulsa para detener","تم حفظ التسجيل ويمكنك إعادة تسجيله":"Grabación guardada. Puedes grabar otra vez.","سجّل صوتك ليظهر مع الفيديو":"Graba tu voz para añadirla al vídeo","إيقاف":"Detener","إعادة":"Otra vez","بدء التسجيل":"Iniciar grabación","صوت الفيديو الأصلي":"Sonido original del vídeo","مكتوم أثناء التصدير":"Silenciado durante la exportación","مفعّل أثناء التصدير":"Activado durante la exportación","تشغيل الصوت":"Activar sonido","كتم الصوت":"Silenciar sonido","الموسيقى المضافة":"Música añadida","استمع للملف وحدد الجزء المستخدم":"Escucha y elige el fragmento que deseas usar","موسيقى":"Música","معاينة":"Vista previa","مدة الملف":"Duración del archivo","التعليق الصوتي":"Voz en off","التسجيل الذي أضفته للمشروع":"Grabación añadida al proyecto","صوتك":"Tu voz","تحديد جزء الموسيقى":"Seleccionar fragmento de música","حرّك المؤشرين لاختيار بداية ونهاية المقطع":"Mueve los controles para elegir el inicio y el final","بداية المقطع":"Inicio","نهاية المقطع":"Final","الجزء المحدد":"Fragmento seleccionado","إعادة ضبط التحديد":"Restablecer selección","إعدادات الموسيقى":"Ajustes de música","اضبط مستوى الصوت ونعومة البداية والنهاية":"Ajusta el volumen y los fundidos","مستوى صوت الموسيقى":"Volumen de música","تلاشي الدخول":"Fundido de entrada","تلاشي الخروج":"Fundido de salida","ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.":"La música y la voz se incluirán al exportar.","النصوص والترجمة":"Texto y subtítulos","اكتب النص هنا":"Escribe tu texto aquí","حجم النص — اسحب النص داخل الفيديو لتحريكه":"Tamaño del texto — arrastra el texto en el vídeo para moverlo","إرجاع النص للوسط":"Centrar texto","اسحب النص بإصبعك لتغيير مكانه":"Arrastra el texto con el dedo para cambiar su posición","خلفية النص":"Fondo del texto","ترجمة تلقائية":"Subtítulos automáticos","التراكب":"Superposición","إضافة صورة فوق الفيديو":"Añadir imagen sobre el vídeo","الشفافية":"Opacidad","الفلاتر":"Filtros","أصلي":"Original","دافئ":"Cálido","أبيض وأسود":"Blanco y negro","حيوي":"Vívido","سينمائي":"Cinemático","شدة الفلتر":"Intensidad del filtro","ضبط الصورة":"Ajustes de imagen","السطوع":"Brillo","التباين":"Contraste","التشبع":"Saturación","إعادة ضبط":"Restablecer","أبعاد الفيديو والخلفية":"Formato y fondo del vídeo","تمويه":"Desenfoque","أسود":"Negro","أبيض":"Blanco"},"fr":{"رجوع":"Retour","أدوات تحرير LIVORA":"Outils de montage LIVORA","استوديو الصوت":"Studio audio","أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.":"Ajoutez musique et voix off, puis réglez-les avant l’export.","إضافة موسيقى":"Ajouter une musique","اختر ملفاً صوتياً من جهازك":"Choisissez un fichier audio sur votre appareil","إيقاف التسجيل":"Arrêter l’enregistrement","إعادة تسجيل التعليق":"Réenregistrer la voix off","تسجيل تعليق صوتي":"Enregistrer une voix off","التسجيل جارٍ الآن — اضغط للإيقاف":"Enregistrement en cours — appuyez pour arrêter","تم حفظ التسجيل ويمكنك إعادة تسجيله":"Enregistrement sauvegardé. Vous pouvez recommencer.","سجّل صوتك ليظهر مع الفيديو":"Enregistrez votre voix pour l’ajouter à la vidéo","إيقاف":"Arrêter","إعادة":"Encore","بدء التسجيل":"Démarrer l’enregistrement","صوت الفيديو الأصلي":"Son original de la vidéo","مكتوم أثناء التصدير":"Coupé pendant l’export","مفعّل أثناء التصدير":"Activé pendant l’export","تشغيل الصوت":"Activer le son","كتم الصوت":"Couper le son","الموسيقى المضافة":"Musique ajoutée","استمع للملف وحدد الجزء المستخدم":"Écoutez et choisissez la partie à utiliser","موسيقى":"Musique","معاينة":"Aperçu","مدة الملف":"Durée du fichier","التعليق الصوتي":"Voix off","التسجيل الذي أضفته للمشروع":"Enregistrement ajouté au projet","صوتك":"Votre voix","تحديد جزء الموسيقى":"Choisir un extrait musical","حرّك المؤشرين لاختيار بداية ونهاية المقطع":"Déplacez les poignées pour choisir le début et la fin","بداية المقطع":"Début","نهاية المقطع":"Fin","الجزء المحدد":"Extrait sélectionné","إعادة ضبط التحديد":"Réinitialiser la sélection","إعدادات الموسيقى":"Réglages musicaux","اضبط مستوى الصوت ونعومة البداية والنهاية":"Réglez le volume et les fondus","مستوى صوت الموسيقى":"Volume de la musique","تلاشي الدخول":"Fondu d’entrée","تلاشي الخروج":"Fondu de sortie","ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.":"La musique et la voix off seront incluses à l’export.","النصوص والترجمة":"Texte et sous-titres","اكتب النص هنا":"Saisissez votre texte ici","حجم النص — اسحب النص داخل الفيديو لتحريكه":"Taille du texte — faites glisser le texte pour le déplacer","إرجاع النص للوسط":"Centrer le texte","اسحب النص بإصبعك لتغيير مكانه":"Faites glisser le texte avec le doigt","خلفية النص":"Arrière-plan du texte","ترجمة تلقائية":"Sous-titres automatiques","التراكب":"Superposition","إضافة صورة فوق الفيديو":"Ajouter une image sur la vidéo","الشفافية":"Opacité","الفلاتر":"Filtres","أصلي":"Original","دافئ":"Chaud","أبيض وأسود":"Noir et blanc","حيوي":"Vif","سينمائي":"Cinématique","شدة الفلتر":"Intensité du filtre","ضبط الصورة":"Réglages de l’image","السطوع":"Luminosité","التباين":"Contraste","التشبع":"Saturation","إعادة ضبط":"Réinitialiser","أبعاد الفيديو والخلفية":"Format et arrière-plan vidéo","تمويه":"Flou","أسود":"Noir","أبيض":"Blanc"},
"zh":{
"رجوع":"返回","أدوات تحرير LIVORA":"LIVORA 编辑工具","استوديو الصوت":"音频工作室","أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.":"添加音乐和旁白，并在导出前进行调整。","إضافة موسيقى":"添加音乐","اختر ملفاً صوتياً من جهازك":"从设备中选择音频文件","إيقاف التسجيل":"停止录音","إعادة تسجيل التعليق":"重新录制旁白","تسجيل تعليق صوتي":"录制旁白","التسجيل جارٍ الآن — اضغط للإيقاف":"正在录音 — 点击停止","تم حفظ التسجيل ويمكنك إعادة تسجيله":"录音已保存，你可以重新录制。","سجّل صوتك ليظهر مع الفيديو":"录制你的声音并添加到视频中","إيقاف":"停止","إعادة":"重录","بدء التسجيل":"开始录音","صوت الفيديو الأصلي":"视频原声","مكتوم أثناء التصدير":"导出时静音","مفعّل أثناء التصدير":"导出时启用","تشغيل الصوت":"开启声音","كتم الصوت":"静音","الموسيقى المضافة":"已添加的音乐","استمع للملف وحدد الجزء المستخدم":"试听文件并选择要使用的片段","موسيقى":"音乐","معاينة":"预览","مدة الملف":"文件时长","التعليق الصوتي":"旁白","التسجيل الذي أضفته للمشروع":"已添加到项目的录音","صوتك":"你的声音","تحديد جزء الموسيقى":"选择音乐片段","حرّك المؤشرين لاختيار بداية ونهاية المقطع":"移动两个控制点以选择片段的起点和终点","بداية المقطع":"片段开始","نهاية المقطع":"片段结束","الجزء المحدد":"所选片段","إعادة ضبط التحديد":"重置选择","إعدادات الموسيقى":"音乐设置","اضبط مستوى الصوت ونعومة البداية والنهاية":"调整音量以及淡入和淡出","مستوى صوت الموسيقى":"音乐音量","تلاشي الدخول":"淡入","تلاشي الخروج":"淡出","ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.":"导出视频时将合并音乐和旁白。","النصوص والترجمة":"文字与字幕","اكتب النص هنا":"在此输入文字","حجم النص — اسحب النص داخل الفيديو لتحريكه":"文字大小 — 拖动视频中的文字以移动位置","إرجاع النص للوسط":"文字居中","اسحب النص بإصبعك لتغيير مكانه":"用手指拖动文字以调整位置","خلفية النص":"文字背景","ترجمة تلقائية":"自动字幕","التراكب":"叠加层","إضافة صورة فوق الفيديو":"在视频上添加图片","الشفافية":"不透明度","الفلاتر":"滤镜","أصلي":"原始","دافئ":"暖色","أبيض وأسود":"黑白","حيوي":"鲜艳","سينمائي":"电影感","شدة الفلتر":"滤镜强度","ضبط الصورة":"图像调整","السطوع":"亮度","التباين":"对比度","التشبع":"饱和度","إعادة ضبط":"重置","أبعاد الفيديو والخلفية":"视频比例与背景","تمويه":"模糊","أسود":"黑色","أبيض":"白色"
},
"ja":{
"رجوع":"戻る","أدوات تحرير LIVORA":"LIVORA編集ツール","استوديو الصوت":"オーディオスタジオ","أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.":"音楽とナレーションを追加し、書き出し前に調整します。","إضافة موسيقى":"音楽を追加","اختر ملفاً صوتياً من جهازك":"端末から音声ファイルを選択","إيقاف التسجيل":"録音を停止","إعادة تسجيل التعليق":"ナレーションを録り直す","تسجيل تعليق صوتي":"ナレーションを録音","التسجيل جارٍ الآن — اضغط للإيقاف":"録音中 — タップして停止","تم حفظ التسجيل ويمكنك إعادة تسجيله":"録音を保存しました。録り直すこともできます。","سجّل صوتك ليظهر مع الفيديو":"声を録音して動画に追加","إيقاف":"停止","إعادة":"もう一度","بدء التسجيل":"録音を開始","صوت الفيديو الأصلي":"動画の元の音声","مكتوم أثناء التصدير":"書き出し時にミュート","مفعّل أثناء التصدير":"書き出し時に有効","تشغيل الصوت":"音声をオン","كتم الصوت":"ミュート","الموسيقى المضافة":"追加した音楽","استمع للملف وحدد الجزء المستخدم":"音声を聴いて使用する部分を選択","موسيقى":"音楽","معاينة":"プレビュー","مدة الملف":"ファイルの長さ","التعليق الصوتي":"ナレーション","التسجيل الذي أضفته للمشروع":"プロジェクトに追加した録音","صوتك":"あなたの声","تحديد جزء الموسيقى":"音楽の範囲を選択","حرّك المؤشرين لاختيار بداية ونهاية المقطع":"ハンドルを動かして開始位置と終了位置を選択","بداية المقطع":"開始","نهاية المقطع":"終了","الجزء المحدد":"選択した範囲","إعادة ضبط التحديد":"選択をリセット","إعدادات الموسيقى":"音楽の設定","اضبط مستوى الصوت ونعومة البداية والنهاية":"音量とフェードイン・フェードアウトを調整","مستوى صوت الموسيقى":"音楽の音量","تلاشي الدخول":"フェードイン","تلاشي الخروج":"フェードアウト","ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.":"書き出し時に音楽とナレーションを動画に含めます。","النصوص والترجمة":"テキストと字幕","اكتب النص هنا":"ここにテキストを入力","حجم النص — اسحب النص داخل الفيديو لتحريكه":"文字サイズ — 動画上の文字をドラッグして移動","إرجاع النص للوسط":"テキストを中央に配置","اسحب النص بإصبعك لتغيير مكانه":"指でテキストをドラッグして位置を変更","خلفية النص":"テキストの背景","ترجمة تلقائية":"自動字幕","التراكب":"オーバーレイ","إضافة صورة فوق الفيديو":"動画に画像を重ねる","الشفافية":"不透明度","الفلاتر":"フィルター","أصلي":"オリジナル","دافئ":"暖色","أبيض وأسود":"白黒","حيوي":"鮮やか","سينمائي":"シネマ","شدة الفلتر":"フィルターの強さ","ضبط الصورة":"画像調整","السطوع":"明るさ","التباين":"コントラスト","التشبع":"彩度","إعادة ضبط":"リセット","أبعاد الفيديو والخلفية":"動画の比率と背景","تمويه":"ぼかし","أسود":"黒","أبيض":"白"
},
"pt":{
"رجوع":"Voltar","أدوات تحرير LIVORA":"Ferramentas de edição do LIVORA","استوديو الصوت":"Estúdio de áudio","أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.":"Adicione música e narração e ajuste-as antes de exportar.","إضافة موسيقى":"Adicionar música","اختر ملفاً صوتياً من جهازك":"Escolha um arquivo de áudio do dispositivo","إيقاف التسجيل":"Parar gravação","إعادة تسجيل التعليق":"Gravar narração novamente","تسجيل تعليق صوتي":"Gravar narração","التسجيل جارٍ الآن — اضغط للإيقاف":"Gravando — toque para parar","تم حفظ التسجيل ويمكنك إعادة تسجيله":"Gravação salva. Você pode gravar novamente.","سجّل صوتك ليظهر مع الفيديو":"Grave sua voz para adicioná-la ao vídeo","إيقاف":"Parar","إعادة":"Novamente","بدء التسجيل":"Iniciar gravação","صوت الفيديو الأصلي":"Áudio original do vídeo","مكتوم أثناء التصدير":"Silenciado durante a exportação","مفعّل أثناء التصدير":"Ativado durante a exportação","تشغيل الصوت":"Ativar som","كتم الصوت":"Silenciar","الموسيقى المضافة":"Música adicionada","استمع للملف وحدد الجزء المستخدم":"Ouça o arquivo e escolha o trecho que deseja usar","موسيقى":"Música","معاينة":"Pré-visualização","مدة الملف":"Duração do arquivo","التعليق الصوتي":"Narração","التسجيل الذي أضفته للمشروع":"Gravação adicionada ao projeto","صوتك":"Sua voz","تحديد جزء الموسيقى":"Selecionar trecho da música","حرّك المؤشرين لاختيار بداية ونهاية المقطع":"Mova os controles para escolher o início e o fim","بداية المقطع":"Início","نهاية المقطع":"Fim","الجزء المحدد":"Trecho selecionado","إعادة ضبط التحديد":"Redefinir seleção","إعدادات الموسيقى":"Configurações da música","اضبط مستوى الصوت ونعومة البداية والنهاية":"Ajuste o volume e os efeitos de entrada e saída","مستوى صوت الموسيقى":"Volume da música","تلاشي الدخول":"Aumento gradual","تلاشي الخروج":"Redução gradual","ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.":"A música e a narração serão incluídas no vídeo exportado.","النصوص والترجمة":"Texto e legendas","اكتب النص هنا":"Digite seu texto aqui","حجم النص — اسحب النص داخل الفيديو لتحريكه":"Tamanho do texto — arraste o texto no vídeo para movê-lo","إرجاع النص للوسط":"Centralizar texto","اسحب النص بإصبعك لتغيير مكانه":"Arraste o texto com o dedo para reposicioná-lo","خلفية النص":"Fundo do texto","ترجمة تلقائية":"Legendas automáticas","التراكب":"Sobreposição","إضافة صورة فوق الفيديو":"Adicionar imagem sobre o vídeo","الشفافية":"Opacidade","الفلاتر":"Filtros","أصلي":"Original","دافئ":"Quente","أبيض وأسود":"Preto e branco","حيوي":"Vívido","سينمائي":"Cinematográfico","شدة الفلتر":"Intensidade do filtro","ضبط الصورة":"Ajustes de imagem","السطوع":"Brilho","التباين":"Contraste","التشبع":"Saturação","إعادة ضبط":"Redefinir","أبعاد الفيديو والخلفية":"Proporção e fundo do vídeo","تمويه":"Desfoque","أسود":"Preto","أبيض":"Branco"
},
"ko":{
"رجوع":"뒤로","أدوات تحرير LIVORA":"LIVORA 편집 도구","استوديو الصوت":"오디오 스튜디오","أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.":"음악과 내레이션을 추가하고 내보내기 전에 조정하세요.","إضافة موسيقى":"음악 추가","اختر ملفاً صوتياً من جهازك":"기기에서 오디오 파일 선택","إيقاف التسجيل":"녹음 중지","إعادة تسجيل التعليق":"내레이션 다시 녹음","تسجيل تعليق صوتي":"내레이션 녹음","التسجيل جارٍ الآن — اضغط للإيقاف":"녹음 중 — 눌러서 중지","تم حفظ التسجيل ويمكنك إعادة تسجيله":"녹음이 저장되었습니다. 다시 녹음할 수 있습니다.","سجّل صوتك ليظهر مع الفيديو":"목소리를 녹음해 동영상에 추가하세요","إيقاف":"중지","إعادة":"다시","بدء التسجيل":"녹음 시작","صوت الفيديو الأصلي":"동영상 원본 오디오","مكتوم أثناء التصدير":"내보내는 동안 음소거","مفعّل أثناء التصدير":"내보내는 동안 활성화","تشغيل الصوت":"소리 켜기","كتم الصوت":"음소거","الموسيقى المضافة":"추가된 음악","استمع للملف وحدد الجزء المستخدم":"파일을 듣고 사용할 구간을 선택하세요","موسيقى":"음악","معاينة":"미리보기","مدة الملف":"파일 길이","التعليق الصوتي":"내레이션","التسجيل الذي أضفته للمشروع":"프로젝트에 추가한 녹음","صوتك":"내 목소리","تحديد جزء الموسيقى":"음악 구간 선택","حرّك المؤشرين لاختيار بداية ونهاية المقطع":"핸들을 움직여 시작과 끝을 선택하세요","بداية المقطع":"시작","نهاية المقطع":"끝","الجزء المحدد":"선택한 구간","إعادة ضبط التحديد":"선택 초기화","إعدادات الموسيقى":"음악 설정","اضبط مستوى الصوت ونعومة البداية والنهاية":"볼륨과 페이드 인·아웃을 조정하세요","مستوى صوت الموسيقى":"음악 볼륨","تلاشي الدخول":"페이드 인","تلاشي الخروج":"페이드 아웃","ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.":"내보낸 동영상에 음악과 내레이션이 포함됩니다.","النصوص والترجمة":"텍스트 및 자막","اكتب النص هنا":"여기에 텍스트 입력","حجم النص — اسحب النص داخل الفيديو لتحريكه":"텍스트 크기 — 동영상에서 텍스트를 끌어 이동","إرجاع النص للوسط":"텍스트 가운데 정렬","اسحب النص بإصبعك لتغيير مكانه":"손가락으로 텍스트를 끌어 위치 변경","خلفية النص":"텍스트 배경","ترجمة تلقائية":"자동 자막","التراكب":"오버레이","إضافة صورة فوق الفيديو":"동영상 위에 이미지 추가","الشفافية":"불투명도","الفلاتر":"필터","أصلي":"원본","دافئ":"따뜻함","أبيض وأسود":"흑백","حيوي":"선명함","سينمائي":"시네마틱","شدة الفلتر":"필터 강도","ضبط الصورة":"이미지 조정","السطوع":"밝기","التباين":"대비","التشبع":"채도","إعادة ضبط":"초기화","أبعاد الفيديو والخلفية":"동영상 비율 및 배경","تمويه":"흐림","أسود":"검정","أبيض":"흰색"
},
"tr":{
"رجوع":"Geri","أدوات تحرير LIVORA":"LIVORA düzenleme araçları","استوديو الصوت":"Ses stüdyosu","أضف الموسيقى والتعليق الصوتي واضبطهما قبل التصدير.":"Dışa aktarmadan önce müzik ve seslendirme ekleyip ayarlayın.","إضافة موسيقى":"Müzik ekle","اختر ملفاً صوتياً من جهازك":"Cihazınızdan bir ses dosyası seçin","إيقاف التسجيل":"Kaydı durdur","إعادة تسجيل التعليق":"Seslendirmeyi yeniden kaydet","تسجيل تعليق صوتي":"Seslendirme kaydet","التسجيل جارٍ الآن — اضغط للإيقاف":"Kayıt yapılıyor — durdurmak için dokunun","تم حفظ التسجيل ويمكنك إعادة تسجيله":"Kayıt kaydedildi. Yeniden kayıt yapabilirsiniz.","سجّل صوتك ليظهر مع الفيديو":"Videoya eklemek için sesinizi kaydedin","إيقاف":"Durdur","إعادة":"Tekrar","بدء التسجيل":"Kaydı başlat","صوت الفيديو الأصلي":"Videonun orijinal sesi","مكتوم أثناء التصدير":"Dışa aktarırken sessiz","مفعّل أثناء التصدير":"Dışa aktarırken etkin","تشغيل الصوت":"Sesi aç","كتم الصوت":"Sesi kapat","الموسيقى المضافة":"Eklenen müzik","استمع للملف وحدد الجزء المستخدم":"Dosyayı dinleyin ve kullanacağınız bölümü seçin","موسيقى":"Müzik","معاينة":"Önizleme","مدة الملف":"Dosya süresi","التعليق الصوتي":"Seslendirme","التسجيل الذي أضفته للمشروع":"Projeye eklediğiniz kayıt","صوتك":"Sesiniz","تحديد جزء الموسيقى":"Müzik bölümünü seç","حرّك المؤشرين لاختيار بداية ونهاية المقطع":"Başlangıç ve bitişi seçmek için tutamaçları hareket ettirin","بداية المقطع":"Başlangıç","نهاية المقطع":"Bitiş","الجزء المحدد":"Seçilen bölüm","إعادة ضبط التحديد":"Seçimi sıfırla","إعدادات الموسيقى":"Müzik ayarları","اضبط مستوى الصوت ونعومة البداية والنهاية":"Ses düzeyini ve giriş-çıkış geçişlerini ayarlayın","مستوى صوت الموسيقى":"Müzik ses düzeyi","تلاشي الدخول":"Açılış geçişi","تلاشي الخروج":"Kapanış geçişi","ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.":"Dışa aktarılan videoya müzik ve seslendirme eklenir.","النصوص والترجمة":"Metin ve altyazılar","اكتب النص هنا":"Metninizi buraya yazın","حجم النص — اسحب النص داخل الفيديو لتحريكه":"Metin boyutu — taşımak için videodaki metni sürükleyin","إرجاع النص للوسط":"Metni ortala","اسحب النص بإصبعك لتغيير مكانه":"Konumunu değiştirmek için metni parmağınızla sürükleyin","خلفية النص":"Metin arka planı","ترجمة تلقائية":"Otomatik altyazılar","التراكب":"Kaplama","إضافة صورة فوق الفيديو":"Videonun üzerine görsel ekle","الشفافية":"Opaklık","الفلاتر":"Filtreler","أصلي":"Orijinal","دافئ":"Sıcak","أبيض وأسود":"Siyah beyaz","حيوي":"Canlı","سينمائي":"Sinematik","شدة الفلتر":"Filtre yoğunluğu","ضبط الصورة":"Görüntü ayarları","السطوع":"Parlaklık","التباين":"Kontrast","التشبع":"Doygunluk","إعادة ضبط":"Sıfırla","أبعاد الفيديو والخلفية":"Video oranı ve arka plan","تمويه":"Bulanıklaştır","أسود":"Siyah","أبيض":"Beyaz"
}}} as Record<string,Record<string,string>>;
  const tr = (value:string) => language==="ar" ? value : (panelTranslations[language]?.[value] || panelTranslations.en[value] || value);
  const editorActionLabels: Record<EditorLanguage, { done: string; publishReel: string }> = {
    ar: { done: "تم", publishReel: "نشر كريلز" },
    en: { done: "Done", publishReel: "Publish as Reel" },
    es: { done: "Hecho", publishReel: "Publicar como Reel" },
    fr: { done: "Terminé", publishReel: "Publier comme Reel" },
    zh: { done: "完成", publishReel: "发布为 Reels" },
    ja: { done: "完了", publishReel: "リールとして公開" },
    pt: { done: "Concluído", publishReel: "Publicar como Reel" },
    ko: { done: "완료", publishReel: "릴스로 게시" },
    tr: { done: "Tamamlandı", publishReel: "Reel olarak paylaş" }
  };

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
  const [audioUrl, setAudioUrl] = useState("");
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
    setDownloadProgress(100);setDownloadRemaining(0);setDownloadStatus("starting");
    try{
      const link=document.createElement("a");
      link.href=exportUrl;
      link.download=exportFileName||"LIVORA-video.mp4";
      link.rel="noopener";
      link.style.display="none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setDownloadStatus("done");
      notify("بدأ حفظ الفيديو على جهازك. تابع التنزيل من إشعارات الجهاز.");
    }catch(error){
      setDownloadStatus("error");
      const message=error instanceof Error?error.message:"";
      notify(message? `تعذر حفظ الفيديو: ${message}`:"تعذر حفظ الفيديو. حاول مرة أخرى.");
    }
  };
  const exportPreview=async(sendToStory=false)=>{
    if(!selectedClip||!videoRef.current){notify("أضف مقطع فيديو أولاً");return;}
    const video=videoRef.current;
    if(!selectedClip.file.type.startsWith("video/")){notify("التصدير التجريبي يحتاج مقطع فيديو");return;}
    const clipStart=selectedClip.start;
    const clipEnd=Math.min(selectedClip.end||selectedClip.duration,selectedClip.duration);
    const clipLength=Math.max(0,clipEnd-clipStart);
    if(clipLength<=0){notify("حدد بداية ونهاية صحيحتين للمقطع.");return;}
    if(clipLength>300){notify("الحد الأقصى لتصدير الفيديو 5 دقائق. قص المقطع إلى 5 دقائق أو أقل.");return;}
    setExportProgress(0);setExporting(true);
    let input:Input|undefined;
    let output:Output<Mp4OutputFormat,BufferTarget>|null=null;
    let videoSource:CanvasSource|undefined;
    let audioSource:AudioBufferSource|undefined;
    try{
      const canvas=document.createElement("canvas");
      canvas.width=720;
      const targetHeight=ratio==="16:9"?405:ratio==="1:1"?720:ratio==="4:5"?900:1280;
      canvas.height=Math.max(2,Math.round(targetHeight/2)*2);
      const ctx=canvas.getContext("2d",{alpha:false});
      if(!ctx)throw new Error("تعذر إنشاء مساحة معالجة الفيديو.");
      input=new Input({formats:ALL_FORMATS,source:new BlobSource(selectedClip.file)});
      const videoTrack=await input.getPrimaryVideoTrack();
      if(!videoTrack)throw new Error("لم يتم العثور على مسار فيديو قابل للقراءة داخل الملف.");
      if(!(await videoTrack.canDecode()))throw new Error("ترميز الفيديو الأصلي غير مدعوم على هذا الجهاز.");
      const videoSink=new VideoSampleSink(videoTrack);
      const audioTrack=videoMuted?null:await input.getPrimaryAudioTrack();
      const sourceAudioCanDecode=Boolean(audioTrack&&await audioTrack.canDecode());
      const hasAudioOutput=sourceAudioCanDecode||Boolean(audioUrl||voiceUrl);
      const quality=new Quality({bitrate:4000000});
      videoSource=new CanvasSource(canvas,{codec:"avc",quality});
      output=new Output({format:new Mp4OutputFormat(),target:new BufferTarget()});
      output.addVideoTrack(videoSource,{frameRate:60});
      if(hasAudioOutput){
        audioSource=new AudioBufferSource({codec:"aac",quality:new Quality({bitrate:128000})});
        output.addAudioTrack(audioSource);
      }
      await output.start();

      const drawOverlay=()=>{
        if(text){
          const previewWidth=video.parentElement?.clientWidth||video.clientWidth||canvas.width;
          const textScale=canvas.width/Math.max(1,previewWidth);
          const textSize=fontSize*textScale;
          const tx=canvas.width*textX/100;
          const ty=canvas.height*textY/100;
          ctx.font=`bold ${textSize}px sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";
          if(textBg){
            const measured=ctx.measureText(text).width;const padX=textSize*.35;const boxH=textSize*1.5;
            ctx.fillStyle="rgba(0,0,0,.55)";
            ctx.fillRect(Math.max(0,Math.min(canvas.width-(measured+padX*2),tx-measured/2-padX)),Math.max(0,Math.min(canvas.height-boxH,ty-boxH/2)),Math.min(canvas.width,measured+padX*2),boxH);
          }
          ctx.fillStyle=textColor;ctx.fillText(text,tx,ty,canvas.width*.9);
        }
      };
      let writtenFrames=0;
      let lastTimestamp=-1;
      for await(const sample of videoSink.samples(clipStart,clipEnd)){
        try{
          const sourceTimestamp=sample.timestamp;
          const frameEnd=sourceTimestamp+sample.duration;
          const overlapStart=Math.max(sourceTimestamp,clipStart);
          const overlapEnd=Math.min(frameEnd,clipEnd);
          if(overlapEnd<=overlapStart)continue;
          const timestamp=overlapStart-clipStart;
          if(timestamp<=lastTimestamp+0.000001)continue;
          ctx.fillStyle="#050708";ctx.fillRect(0,0,canvas.width,canvas.height);
          ctx.save();
          ctx.filter=`${filterCss} brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
          const sourceWidth=sample.displayWidth||sample.codedWidth;
          const sourceHeight=sample.displayHeight||sample.codedHeight;
          // Fit the complete source frame inside the selected output ratio; never crop by scaling to cover.
          const scale=Math.min(canvas.width/sourceWidth,canvas.height/sourceHeight);
          const drawWidth=sourceWidth*scale,drawHeight=sourceHeight*scale;
          sample.draw(ctx,(canvas.width-drawWidth)/2,(canvas.height-drawHeight)/2,drawWidth,drawHeight);
          ctx.restore();
          drawOverlay();
          await videoSource.add(timestamp,overlapEnd-overlapStart);
          lastTimestamp=timestamp;writtenFrames++;
          if(writtenFrames%12===0){
            setExportProgress(Math.min(95,Math.round((overlapEnd-clipStart)/clipLength*95)));
            await new Promise<void>(resolve=>setTimeout(resolve,0));
          }
        }finally{sample.close();}
      }
      if(!writtenFrames)throw new Error("لم نتمكن من قراءة أي إطار ضمن الجزء المحدد.");
      // Close the completed video track before feeding audio to avoid muxer backpressure.
      videoSource.close();videoSource=undefined;
      setExportProgress(96);
      if(audioTrack&&sourceAudioCanDecode){
        const sampleRate=48000;
        const frameCount=Math.ceil(clipLength*sampleRate);
        const offline=new OfflineAudioContext(2,frameCount,sampleRate);
        const addBuffer=(buffer:AudioBuffer,timestamp:number,trimStart=0,trimEnd=buffer.duration,gainValue=1,fadeInDuration=0,fadeOutDuration=0)=>{
          const absoluteStart=Math.max(timestamp,clipStart);
          const absoluteEnd=Math.min(timestamp+buffer.duration,clipEnd);
          const startInBuffer=trimStart+Math.max(0,clipStart-timestamp);
          const endInBuffer=Math.min(trimEnd,trimStart+(absoluteEnd-absoluteStart));
          if(absoluteEnd<=absoluteStart||endInBuffer<=startInBuffer)return;
          const source=offline.createBufferSource();source.buffer=buffer;
          const gain=offline.createGain();gain.gain.setValueAtTime(gainValue,Math.max(0,absoluteStart-clipStart));
          const duration=absoluteEnd-absoluteStart;
          if(fadeInDuration>0){gain.gain.setValueAtTime(0,Math.max(0,absoluteStart-clipStart));gain.gain.linearRampToValueAtTime(gainValue,Math.max(0,absoluteStart-clipStart)+Math.min(fadeInDuration,duration));}
          if(fadeOutDuration>0){const fadeStart=Math.max(0,absoluteEnd-clipStart-Math.min(fadeOutDuration,duration));gain.gain.setValueAtTime(gainValue,fadeStart);gain.gain.linearRampToValueAtTime(0,Math.max(0,absoluteEnd-clipStart));}
          source.connect(gain);gain.connect(offline.destination);
          source.start(Math.max(0,absoluteStart-clipStart),Math.max(0,startInBuffer),Math.max(0,endInBuffer-startInBuffer));
        };
        const audioSink=new AudioBufferSink(audioTrack);
        for await(const item of audioSink.buffers(clipStart,clipEnd)){
          try{addBuffer(item.buffer,item.timestamp);}
          finally{ /* AudioBuffer is owned by the sink result. */ }
        }
        const decodeAudioUrl=async(url:string)=>{
          const response=await fetch(url);if(!response.ok)throw new Error("تعذر قراءة أحد الملفات الصوتية المضافة.");
          const data=await response.arrayBuffer();
          const decoder=new AudioContext();
          try{return await decoder.decodeAudioData(data);}
          finally{await decoder.close();}
        };
        if(audioUrl){
          const music=await decodeAudioUrl(audioUrl);
          const musicEnd=audioEnd>audioStart?Math.min(audioEnd,music.duration):music.duration;
          const musicDuration=Math.max(0,musicEnd-audioStart);
          if(musicDuration>0){
            const musicSource=offline.createBufferSource();musicSource.buffer=music;
            const gain=offline.createGain();const startAt=0;const endAt=Math.min(clipLength,musicDuration);
            const volume=audioVolume/100;const fadeInDuration=Math.min(fadeIn,endAt);const fadeOutDuration=Math.min(fadeOut,endAt);
            gain.gain.setValueAtTime(fadeInDuration>0?0:volume,startAt);
            if(fadeInDuration>0)gain.gain.linearRampToValueAtTime(volume,fadeInDuration);
            if(fadeOutDuration>0){gain.gain.setValueAtTime(volume,Math.max(startAt,endAt-fadeOutDuration));gain.gain.linearRampToValueAtTime(0,endAt);}
            musicSource.connect(gain);gain.connect(offline.destination);
            musicSource.start(0,audioStart,musicDuration);
          }
        }
        if(voiceUrl){
          const voice=await decodeAudioUrl(voiceUrl);
          const voiceSource=offline.createBufferSource();voiceSource.buffer=voice;voiceSource.connect(offline.destination);
          voiceSource.start(0,0,Math.min(voice.duration,clipLength));
        }
        const mixedBuffer=await offline.startRendering();
        await audioSource!.add(mixedBuffer);
      }else if(audioUrl||voiceUrl){
        const sampleRate=48000;const offline=new OfflineAudioContext(2,Math.ceil(clipLength*sampleRate),sampleRate);
        const decodeAudioUrl=async(url:string)=>{const response=await fetch(url);if(!response.ok)throw new Error("تعذر قراءة أحد الملفات الصوتية المضافة.");const data=await response.arrayBuffer();const decoder=new AudioContext();try{return await decoder.decodeAudioData(data);}finally{await decoder.close();}};
        if(audioUrl){const music=await decodeAudioUrl(audioUrl);const source=offline.createBufferSource();source.buffer=music;const gain=offline.createGain();const end=Math.min(clipLength,Math.max(0,(audioEnd||music.duration)-audioStart));const volume=audioVolume/100;gain.gain.setValueAtTime(fadeIn>0?0:volume,0);if(fadeIn>0)gain.gain.linearRampToValueAtTime(volume,Math.min(fadeIn,end));if(fadeOut>0){gain.gain.setValueAtTime(volume,Math.max(0,end-fadeOut));gain.gain.linearRampToValueAtTime(0,end);}source.connect(gain);gain.connect(offline.destination);if(end>0)source.start(0,audioStart,end);}
        if(voiceUrl){const voice=await decodeAudioUrl(voiceUrl);const source=offline.createBufferSource();source.buffer=voice;source.connect(offline.destination);source.start(0,0,Math.min(voice.duration,clipLength));}
        const mixedBuffer=await offline.startRendering();await audioSource!.add(mixedBuffer);
      }
      setExportProgress(98);
      audioSource?.close();audioSource=undefined;
      await output.finalize();
      const buffer=output.target.buffer;if(!buffer)throw new Error("تعذر تجهيز ملف MP4 بعد الترميز.");
      const blob=new Blob([buffer],{type:"video/mp4"});const fileName="LIVORA-video.mp4";
      const exportedFile=new File([blob],fileName,{type:"video/mp4"});
      if(sendToStory&&onUseAsStory){onUseAsStory(exportedFile);notify("تم تجهيز الفيديو لإضافته إلى قصتك.");}
      else{setExportFileName(fileName);setExportFile(exportedFile);setExportUrl(old=>{if(old)URL.revokeObjectURL(old);return URL.createObjectURL(blob);});notify("تم تجهيز الفيديو. اضغط تنزيل الفيديو ثم اختر حفظ في الملفات.");}
      setExportProgress(100);video.pause();setPlaying(false);
    }catch(error){
      if(output&&output.state!=="finalized"&&output.state!=="canceled")await output.cancel().catch(()=>undefined);
      notify(error instanceof Error?error.message:"تعذر تصدير المعاينة على هذا الجهاز");
    }finally{
      videoSource?.close();audioSource?.close();input?.dispose();setExporting(false);
    }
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
          <div className="ve-preview" style={{background:"#101713",aspectRatio:ratio==="9:16"?"9 / 16":ratio==="1:1"?"1 / 1":ratio==="4:5"?"4 / 5":"16 / 9"}}>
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
          <div className="ve-audio-source-grid">
            <label className="ve-audio-source-card"><span className="ve-audio-source-icon"><Music2 size={20}/></span><b>{tr("إضافة موسيقى")}</b><small>{audioUrl?"تمت إضافة ملف موسيقي":tr("اختر ملفاً صوتياً من جهازك")}</small><input type="file" accept="audio/*" onChange={e=>{const f=e.target.files?.[0];if(f){setAudioUrl(URL.createObjectURL(f));setAudioDuration(0);setAudioStart(0);setAudioEnd(0);}}}/></label>
            <button className={`ve-audio-source-card ve-voice-record-card ${recording?"is-recording":voiceUrl?"has-recording":""}`} type="button" onClick={recording?stopVoice:startVoice}><span className="ve-audio-source-icon ve-voice-mic-icon">{recording?<span className="ve-voice-recording-bars"><i/><i/><i/></span>:<Mic size={23}/>}</span><span className="ve-voice-record-copy"><b>{recording?tr("إيقاف التسجيل"):voiceUrl?tr("إعادة تسجيل التعليق"):tr("تسجيل تعليق صوتي")}</b><small>{recording?tr("التسجيل جارٍ الآن — اضغط للإيقاف"):voiceUrl?tr("تم حفظ التسجيل ويمكنك إعادة تسجيله"):tr("سجّل صوتك ليظهر مع الفيديو")}</small></span><span className="ve-voice-record-action">{recording?tr("إيقاف"):voiceUrl?tr("إعادة"):tr("بدء التسجيل")}</span></button>
          </div>
          <button className={`ve-audio-original-toggle ${videoMuted?"is-muted":""}`} type="button" onClick={()=>setVideoMuted(v=>!v)}><span><Volume2 size={19}/><span><b>{tr("صوت الفيديو الأصلي")}</b><small>{videoMuted?tr("مكتوم أثناء التصدير"):tr("مفعّل أثناء التصدير")}</small></span></span><strong>{videoMuted?tr("تشغيل الصوت"):tr("كتم الصوت")}</strong></button>
          {audioUrl&&<div className="ve-audio-track-card"><div className="ve-audio-track-head"><div><b>{tr("الموسيقى المضافة")}</b><small>{tr("استمع للملف وحدد الجزء المستخدم")}</small></div><span className="ve-audio-track-badge">{tr("موسيقى")}</span></div><audio ref={audioRef} src={audioUrl} preload="metadata" onLoadedMetadata={e=>{const duration=Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0;setAudioDuration(duration);setAudioStart(0);setAudioEnd(duration);}} onTimeUpdate={e=>{setMusicCurrentTime(e.currentTarget.currentTime);if(e.currentTarget.currentTime>=(audioEnd||audioDuration)&&musicPlaying){e.currentTarget.pause();setMusicPlaying(false);}}} onEnded={()=>setMusicPlaying(false)} style={{display:"none"}}/><div className="ve-custom-audio-player"><button type="button" className="ve-audio-play" onClick={()=>{const el=audioRef.current;if(!el)return;if(musicPlaying){el.pause();setMusicPlaying(false);}else{if(el.currentTime<(audioStart)||el.currentTime>=(audioEnd||audioDuration))el.currentTime=audioStart;void el.play().then(()=>setMusicPlaying(true)).catch(()=>notify("تعذر تشغيل الملف الصوتي."));}}} aria-label={musicPlaying?"إيقاف الموسيقى":"تشغيل الموسيقى"}>{musicPlaying?<Pause size={18}/>:<Play size={18}/>}</button><div className="ve-audio-player-main"><div className="ve-audio-player-time"><b>{formatTime(musicCurrentTime)}</b><span>{formatTime(audioDuration)}</span></div><input aria-label="موضع تشغيل الموسيقى" type="range" min="0" max={Math.max(.1,audioDuration)} step=".1" value={Math.min(musicCurrentTime,audioDuration||0)} onChange={e=>{const el=audioRef.current;if(el){el.currentTime=Number(e.target.value);setMusicCurrentTime(el.currentTime);}}}/></div><span className="ve-audio-player-tag">{tr("معاينة")}</span></div><div className="ve-audio-track-meta"><span>{tr("مدة الملف")}</span><b>{formatTime(audioDuration)}</b></div></div>}
          {voiceUrl&&<div className="ve-audio-track-card"><div className="ve-audio-track-head"><div><b>{tr("التعليق الصوتي")}</b><small>{tr("التسجيل الذي أضفته للمشروع")}</small></div><span className="ve-audio-track-badge">{tr("صوتك")}</span></div><audio ref={voiceAudioRef} src={voiceUrl} preload="metadata" onLoadedMetadata={e=>setVoiceDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)} onTimeUpdate={e=>setVoiceCurrentTime(e.currentTarget.currentTime)} onEnded={()=>setVoicePlaying(false)} style={{display:"none"}}/><div className="ve-custom-audio-player"><button type="button" className="ve-audio-play" onClick={()=>{const el=voiceAudioRef.current;if(!el)return;if(voicePlaying){el.pause();setVoicePlaying(false);}else{void el.play().then(()=>setVoicePlaying(true)).catch(()=>notify("تعذر تشغيل التعليق الصوتي."));}}} aria-label={voicePlaying?"إيقاف التعليق":"تشغيل التعليق"}>{voicePlaying?<Pause size={18}/>:<Play size={18}/>}</button><div className="ve-audio-player-main"><div className="ve-audio-player-time"><b>{formatTime(voiceCurrentTime)}</b><span>{formatTime(voiceDuration)}</span></div><input aria-label="موضع تشغيل التعليق الصوتي" type="range" min="0" max={Math.max(.1,voiceDuration)} step=".1" value={Math.min(voiceCurrentTime,voiceDuration||0)} onChange={e=>{const el=voiceAudioRef.current;if(el){el.currentTime=Number(e.target.value);setVoiceCurrentTime(el.currentTime);}}}/></div><span className="ve-audio-player-tag">{tr("معاينة")}</span></div></div>}
          {audioUrl&&<div className="ve-audio-trim"><div className="ve-audio-trim-heading"><div><b>{tr("تحديد جزء الموسيقى")}</b><small>{tr("حرّك المؤشرين لاختيار بداية ونهاية المقطع")}</small></div><span className="ve-audio-trim-duration">{formatTime(Math.max(0,(audioEnd||audioDuration)-audioStart))}</span></div><div className="ve-audio-trim-step"><div className="ve-audio-trim-label"><b>{tr("بداية المقطع")}</b><strong>{formatTime(audioStart)}</strong></div><input aria-label="بداية الجزء الموسيقي" type="range" min="0" max={Math.max(.1,audioDuration)} step=".1" value={Math.min(audioStart,Math.max(.1,audioDuration))} onChange={e=>setAudioStart(Math.min(Number(e.target.value),Math.max(0,(audioEnd||audioDuration)-.1)))}/></div><div className="ve-audio-trim-step"><div className="ve-audio-trim-label"><b>{tr("نهاية المقطع")}</b><strong>{formatTime(audioEnd||audioDuration)}</strong></div><input aria-label="نهاية الجزء الموسيقي" type="range" min={Math.min(audioStart+.1,audioDuration||.1)} max={Math.max(audioDuration,.1)} step=".1" value={audioEnd||audioDuration||.1} onChange={e=>setAudioEnd(Math.max(audioStart+.1,Number(e.target.value)))}/></div><div className="ve-audio-trim-footer"><span>{tr("الجزء المحدد")} <b>{formatTime(Math.max(0,(audioEnd||audioDuration)-audioStart))}</b></span><button type="button" onClick={()=>{setAudioStart(0);setAudioEnd(audioDuration);}}>{tr("إعادة ضبط التحديد")}</button></div></div>}
          <div className="ve-audio-settings"><div className="ve-audio-settings-title"><b>{tr("إعدادات الموسيقى")}</b><small>{tr("اضبط مستوى الصوت ونعومة البداية والنهاية")}</small></div><label><span>{tr("مستوى صوت الموسيقى")} <b>{audioVolume}%</b></span><input type="range" min="0" max="100" value={audioVolume} onChange={e=>setAudioVolume(Number(e.target.value))}/></label><label><span>{tr("تلاشي الدخول")} <b>{fadeIn} ث</b></span><input type="range" min="0" max="10" value={fadeIn} onChange={e=>setFadeIn(Number(e.target.value))}/></label><label><span>{tr("تلاشي الخروج")} <b>{fadeOut} ث</b></span><input type="range" min="0" max="10" value={fadeOut} onChange={e=>setFadeOut(Number(e.target.value))}/></label></div>
          <p className="ve-audio-note">{tr("ستُدمج الموسيقى والتعليق الصوتي في الفيديو عند التصدير.")}</p>
         </div>}
        {tool==="text"&&<><h3><Type/> {tr("النصوص والترجمة")}</h3><input value={text} onChange={e=>setText(e.target.value)} placeholder={tr("اكتب النص هنا")}/><label>{tr("حجم النص — اسحب النص داخل الفيديو لتحريكه")}<input type="range" min="14" max="100" value={fontSize} onChange={e=>setFontSize(Number(e.target.value))}/></label><div className="ve-actions"><button type="button" onClick={()=>{setTextX(50);setTextY(50);}}>{tr("إرجاع النص للوسط")}</button><span className="ve-position-hint">{tr("اسحب النص بإصبعك لتغيير مكانه")}</span></div><div className="ve-actions">{["#ffffff","#44dfa0","#ffd166","#ff6b6b","#69b7ff"].map(c=><button type="button" key={c} aria-label={`اختيار لون النص ${c}`} title={c} style={{background:c,color:"transparent",fontSize:0,width:42,height:42,minWidth:42,padding:0,borderRadius:12,border:textColor===c?"3px solid #eafff1":"2px solid #ffffff30",boxShadow:textColor===c?"0 0 0 2px #48d99555":"none"}} onClick={()=>setTextColor(c)}>{""}</button>)}<button type="button" onClick={()=>setTextBg(v=>!v)}>{tr("خلفية النص")}</button></div><button type="button" onClick={()=>notify("الترجمة التلقائية تحتاج خدمة تحويل كلام إلى نص.")}><Captions/> {tr("ترجمة تلقائية")}</button><small>الخط واللون والحجم والخلفية تعمل في المعاينة والتصدير التجريبي؛ الحركات والقوالب المتقدمة مرحلة لاحقة.</small></>}
        {tool==="overlay"&&<><h3><Layers/> {tr("التراكب")}</h3><label><ImagePlus/> {tr("إضافة صورة فوق الفيديو")}<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f){setOverlayUrl(URL.createObjectURL(f));}}}/></label><label>{tr("الشفافية")}<input type="range" min="0" max="100" value={overlayOpacity} onChange={e=>setOverlayOpacity(Number(e.target.value))}/></label><small>تحريك وتدوير التراكب وأنماط الدمج وإزالة الخلفية والأقنعة تحتاج طبقة تركيب متقدمة.</small></>}
        {tool==="filter"&&<><h3><Sparkles/> {tr("الفلاتر")}</h3><div className="ve-actions">{[{id:"none",name:tr("أصلي")},{id:"warm",name:tr("دافئ")},{id:"mono",name:tr("أبيض وأسود")},{id:"vivid",name:tr("حيوي")},{id:"cinema",name:tr("سينمائي")}].map(f=><button type="button" className={filter===f.id?"active":""} key={f.id} onClick={()=>setFilter(f.id)}>{f.name}</button>)}</div><label>{tr("شدة الفلتر")}<input type="range" min="0" max="100" value={filterStrength} onChange={e=>setFilterStrength(Number(e.target.value))}/></label><small>المعاينة المباشرة متاحة؛ تطبيق الفلتر على كل المقاطع أثناء التصدير قيد التطوير.</small></>}
        {tool==="adjust"&&<><h3><SlidersHorizontal/> {tr("ضبط الصورة")}</h3>{[[tr("السطوع"),brightness,setBrightness],[tr("التباين"),contrast,setContrast],[tr("التشبع"),saturation,setSaturation]].map(([label,value,setter]:any)=><label key={label}>{label}<input type="range" min="0" max="200" value={value} onChange={e=>setter(Number(e.target.value))}/></label>)}<button type="button" onClick={()=>{setBrightness(100);setContrast(100);setSaturation(100);setFilter("none");}}>{tr("إعادة ضبط")}</button><small>التعريض والحرارة والحدة والظلال والإضاءات والحبيبات ستضاف في مرحلة ضبط متقدمة.</small></>}
        {tool==="ratio"&&<><h3><Crop/> {tr("أبعاد الفيديو والخلفية")}</h3><div className="ve-actions">{["9:16","1:1","4:5","16:9"].map(r=><button type="button" key={r} className={ratio===r?"active":""} onClick={()=>setRatio(r)}>{r}</button>)}</div><small>التكبير والتحريك داخل الإطار متاحان ضمن إعدادات المقطع لاحقاً.</small></>}
      </section>}
    </main>

    {(downloadStatus==="uploading"||downloadStatus==="starting"||downloadStatus==="done"||downloadStatus==="error")&&<div className={`ve-download-progress-panel ${downloadStatus}`} aria-live="polite"><div className="ve-download-progress-head"><span><i className="ve-export-live-dot"/>{downloadStatus==="uploading"?"جارٍ حفظ الفيديو":downloadStatus==="starting"?"اكتمل الرفع — جارٍ تجهيز التنزيل":downloadStatus==="done"?"تم حفظ الفيديو بنجاح":"تعذّر حفظ الفيديو"}</span>{downloadStatus==="uploading"&&<strong>{downloadRemaining!==null?<>متبقي تقريباً <b dir="ltr">{Math.floor(downloadRemaining/60).toString().padStart(2,"0")}:{(downloadRemaining%60).toString().padStart(2,"0")}</b></>:"حساب الوقت المتبقي..."}</strong>}{(downloadStatus==="done"||downloadStatus==="error")&&<button type="button" onClick={()=>setDownloadStatus("idle")} aria-label="إغلاق">×</button>}</div><div className="ve-export-progress-track"><span style={{width:`${downloadStatus==="done"||downloadStatus==="starting"?100:downloadProgress??0}%`}}/></div><small>{downloadStatus==="uploading"?`${downloadProgress??0}% مكتمل — رفع الفيديو إلى التخزين`:downloadStatus==="starting"?"100% — تجهيز رابط التنزيل":downloadStatus==="done"?"100% — أصبح الفيديو جاهزاً للتنزيل":"حاول الحفظ مرة أخرى."}</small></div>}
    <footer className={`ve-footer${exporting?" is-exporting":""}`}>
      {exporting&&<div className="ve-export-progress"><div className="ve-export-progress-head"><span><i className="ve-export-live-dot"/> جارٍ تصدير الفيديو</span></div><div className="ve-export-progress-track"><span style={{width:`${exportProgress}%`}}/></div><small>{exportProgress}% مكتمل</small></div>}
      <div className="ve-download-wrap"><button className="ve-download" type="button" disabled={!exportUrl||downloadStatus==="uploading"||downloadStatus==="starting"} onClick={downloadExport}><Save size={17}/> {editorLabels[20]}</button><span className={`ve-download-status ${downloadStatus}`} aria-live="polite">{downloadStatus==="uploading"?`${downloadProgress??0}%`:downloadStatus==="starting"?"...":downloadStatus==="done"?editorActionLabels[language].done:editorLabels[22]}</span></div>
      <button className="ve-save" type="button" onClick={saveProject}><Save size={16}/> {editorLabels[21]}</button>
      {exportFile && onPublishAsReel && <button className="ve-publish-reel" type="button" onClick={() => onPublishAsReel(exportFile)}><Film size={16}/> {editorActionLabels[language].publishReel}</button>}
      <button className="ve-next" type="button" disabled={!clips.length||exporting} onClick={()=>void exportPreview()}>{exporting?editorLabels[19]:editorLabels[18]}<ArrowLeft size={16}/></button>
      <button className="ve-story" type="button" disabled={!clips.length||exporting||!onUseAsStory} onClick={()=>{if(onUseAsStory)void exportPreview(true);}}><ImagePlus size={16}/>{editorLabels[23]}</button>
    </footer>
    {toast&&<div className="ve-toast">{toast}</div>}
  </div>;
}
