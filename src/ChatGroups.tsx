import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "./lib/supabase";
import MentionComposer from "./MentionComposer";
import { ArrowRight, Users, Plus, Send, UserPlus, X, Settings, Crown, Trash2, Save, Paperclip, Mic, FileText, Download, MoreVertical, Pin, UserMinus, Search, LockKeyhole, Eye } from "lucide-react";

type GroupRow = { id: string; name: string; description: string; created_by: string; updated_at: string; avatar_url?: string | null };
type GroupMessage = { id: string; group_id: string; sender_id: string; content: string; created_at: string; reply_to_message_id?: string | null; edited_at?: string | null; pinned_at?: string | null; pinned_by?: string | null };
type GroupReaction = { id: string; message_id: string; user_id: string; emoji: string };
type GroupProfile = { id: string; username: string | null; display_name: string; avatar_url?: string | null };
type GroupMember = GroupProfile & { role: "owner" | "admin" | "member" };

type ChatGroupLanguage = "ar" | "en" | "es" | "fr" | "zh" | "ja" | "pt" | "ko" | "tr";


const groupTranslations: Record<string, Partial<Record<ChatGroupLanguage, string>>> = {
  "Group conversation": {
    "es": "Conversación grupal",
    "fr": "Conversation de groupe",
    "zh": "群组对话",
    "ja": "グループチャット",
    "pt": "Conversa em grupo",
    "ko": "그룹 대화",
    "tr": "Grup sohbeti"
  },
  "Group options": {
    "es": "Opciones del grupo",
    "fr": "Options du groupe",
    "zh": "群组选项",
    "ja": "グループ設定",
    "pt": "Opções do grupo",
    "ko": "그룹 옵션",
    "tr": "Grup seçenekleri"
  },
  "Add members": {
    "es": "Añadir miembros",
    "fr": "Ajouter des membres",
    "zh": "添加成员",
    "ja": "メンバーを追加",
    "pt": "Adicionar membros",
    "ko": "멤버 추가",
    "tr": "Üye ekle"
  },
  "Manage group": {
    "es": "Administrar grupo",
    "fr": "Gérer le groupe",
    "zh": "管理群组",
    "ja": "グループを管理",
    "pt": "Gerenciar grupo",
    "ko": "그룹 관리",
    "tr": "Grubu yönet"
  },
  "Group management": {
    "es": "Administración del grupo",
    "fr": "Gestion du groupe",
    "zh": "群组管理",
    "ja": "グループ管理",
    "pt": "Gestão do grupo",
    "ko": "그룹 관리",
    "tr": "Grup yönetimi"
  },
  "Close": {
    "es": "Cerrar",
    "fr": "Fermer",
    "zh": "关闭",
    "ja": "閉じる",
    "pt": "Fechar",
    "ko": "닫기",
    "tr": "Kapat"
  },
  "Group name": {
    "es": "Nombre del grupo",
    "fr": "Nom du groupe",
    "zh": "群组名称",
    "ja": "グループ名",
    "pt": "Nome do grupo",
    "ko": "그룹 이름",
    "tr": "Grup adı"
  },
  "Group photo": {
    "es": "Foto del grupo",
    "fr": "Photo du groupe",
    "zh": "群组图片",
    "ja": "グループ写真",
    "pt": "Foto do grupo",
    "ko": "그룹 사진",
    "tr": "Grup fotoğrafı"
  },
  "Choose photo from gallery": {
    "es": "Elegir foto de la galería",
    "fr": "Choisir une photo de la galerie",
    "zh": "从相册选择照片",
    "ja": "ギャラリーから写真を選択",
    "pt": "Escolher foto da galeria",
    "ko": "갤러리에서 사진 선택",
    "tr": "Galeriden fotoğraf seç"
  },
  "No image selected": {
    "es": "No se ha seleccionado ninguna imagen",
    "fr": "Aucune image sélectionnée",
    "zh": "未选择图片",
    "ja": "画像が選択されていません",
    "pt": "Nenhuma imagem selecionada",
    "ko": "선택된 이미지 없음",
    "tr": "Hiçbir resim seçilmedi"
  },
  "Save changes": {
    "es": "Guardar cambios",
    "fr": "Enregistrer les modifications",
    "zh": "保存更改",
    "ja": "変更を保存",
    "pt": "Salvar alterações",
    "ko": "변경 사항 저장",
    "tr": "Değişiklikleri kaydet"
  },
  "Group members": {
    "es": "Miembros del grupo",
    "fr": "Membres du groupe",
    "zh": "群组成员",
    "ja": "グループメンバー",
    "pt": "Membros do grupo",
    "ko": "그룹 구성원",
    "tr": "Grup üyeleri"
  },
  "Owner": {
    "es": "Propietario",
    "fr": "Propriétaire",
    "zh": "群主",
    "ja": "オーナー",
    "pt": "Proprietário",
    "ko": "소유자",
    "tr": "Sahip"
  },
  "Admin": {
    "es": "Administrador",
    "fr": "Administrateur",
    "zh": "管理员",
    "ja": "管理者",
    "pt": "Administrador",
    "ko": "관리자",
    "tr": "Yönetici"
  },
  "Member": {
    "es": "Miembro",
    "fr": "Membre",
    "zh": "成员",
    "ja": "メンバー",
    "pt": "Membro",
    "ko": "회원",
    "tr": "Üye"
  },
  "Remove member": {
    "es": "Eliminar miembro",
    "fr": "Retirer le membre",
    "zh": "移除成员",
    "ja": "メンバーを削除",
    "pt": "Remover membro",
    "ko": "멤버 삭제",
    "tr": "Üyeyi kaldır"
  },
  "Delete group permanently": {
    "es": "Eliminar el grupo permanentemente",
    "fr": "Supprimer définitivement le groupe",
    "zh": "永久删除群组",
    "ja": "グループを完全に削除",
    "pt": "Excluir grupo permanentemente",
    "ko": "그룹 영구 삭제",
    "tr": "Grubu kalıcı olarak sil"
  },
  "Leave group": {
    "es": "Salir del grupo",
    "fr": "Quitter le groupe",
    "zh": "退出群组",
    "ja": "グループを退出",
    "pt": "Sair do grupo",
    "ko": "그룹 나가기",
    "tr": "Gruptan ayrıl"
  },
  "Add friends": {
    "es": "Añadir amigos",
    "fr": "Ajouter des amis",
    "zh": "添加好友",
    "ja": "友達を追加",
    "pt": "Adicionar amigos",
    "ko": "친구 추가",
    "tr": "Arkadaş ekle"
  },
  "Search by username": {
    "es": "Buscar por nombre de usuario",
    "fr": "Rechercher par nom d’utilisateur",
    "zh": "按用户名搜索",
    "ja": "ユーザー名で検索",
    "pt": "Pesquisar por nome de usuário",
    "ko": "사용자 이름으로 검색",
    "tr": "Kullanıcı adına göre ara"
  },
  "Search by username...": {
    "es": "Buscar por nombre de usuario...",
    "fr": "Rechercher par nom d’utilisateur...",
    "zh": "按用户名搜索...",
    "ja": "ユーザー名で検索...",
    "pt": "Pesquisar por nome de usuário...",
    "ko": "사용자 이름으로 검색...",
    "tr": "Kullanıcı adına göre ara..."
  },
  "Pinned message": {
    "es": "Mensaje fijado",
    "fr": "Message épinglé",
    "zh": "置顶消息",
    "ja": "固定メッセージ",
    "pt": "Mensagem fixada",
    "ko": "고정된 메시지",
    "tr": "Sabitlenmiş mesaj"
  },
  "Start the group conversation 💚": {
    "es": "Inicia la conversación del grupo 💚",
    "fr": "Commencez la conversation du groupe 💚",
    "zh": "开始群组对话 💚",
    "ja": "グループチャットを始めましょう 💚",
    "pt": "Comece a conversa do grupo 💚",
    "ko": "그룹 대화를 시작하세요 💚",
    "tr": "Grup sohbetini başlat 💚"
  },
  "Attach image or file": {
    "es": "Adjuntar imagen o archivo",
    "fr": "Joindre une image ou un fichier",
    "zh": "附加图片或文件",
    "ja": "画像またはファイルを添付",
    "pt": "Anexar imagem ou arquivo",
    "ko": "이미지 또는 파일 첨부",
    "tr": "Resim veya dosya ekle"
  },
  "Voice message": {
    "es": "Mensaje de voz",
    "fr": "Message vocal",
    "zh": "语音消息",
    "ja": "音声メッセージ",
    "pt": "Mensagem de voz",
    "ko": "음성 메시지",
    "tr": "Sesli mesaj"
  },
  "Message the group...": {
    "es": "Escribe un mensaje al grupo...",
    "fr": "Écrire un message au groupe...",
    "zh": "发送群组消息...",
    "ja": "グループにメッセージを送信...",
    "pt": "Envie uma mensagem ao grupo...",
    "ko": "그룹에 메시지 보내기...",
    "tr": "Gruba mesaj yaz..."
  },
  "New group": {
    "es": "Nuevo grupo",
    "fr": "Nouveau groupe",
    "zh": "新建群组",
    "ja": "新しいグループ",
    "pt": "Novo grupo",
    "ko": "새 그룹",
    "tr": "Yeni grup"
  },
  "Create a new group": {
    "es": "Crear un nuevo grupo",
    "fr": "Créer un nouveau groupe",
    "zh": "创建新群组",
    "ja": "新しいグループを作成",
    "pt": "Criar um novo grupo",
    "ko": "새 그룹 만들기",
    "tr": "Yeni grup oluştur"
  },
  "Search members": {
    "es": "Buscar miembros",
    "fr": "Rechercher des membres",
    "zh": "搜索成员",
    "ja": "メンバーを検索",
    "pt": "Pesquisar membros",
    "ko": "멤버 검색",
    "tr": "Üyeleri ara"
  },
  "Your friends": {
    "es": "Tus amigos",
    "fr": "Vos amis",
    "zh": "你的好友",
    "ja": "友達",
    "pt": "Seus amigos",
    "ko": "친구",
    "tr": "Arkadaşların"
  },
  "Search results": {
    "es": "Resultados de búsqueda",
    "fr": "Résultats de recherche",
    "zh": "搜索结果",
    "ja": "検索結果",
    "pt": "Resultados da pesquisa",
    "ko": "검색 결과",
    "tr": "Arama sonuçları"
  },
  "Group privacy": {
    "es": "Privacidad del grupo",
    "fr": "Confidentialité du groupe",
    "zh": "群组隐私",
    "ja": "グループのプライバシー",
    "pt": "Privacidade do grupo",
    "ko": "그룹 개인정보 보호",
    "tr": "Grup gizliliği"
  },
  "Always private": {
    "es": "Siempre privado",
    "fr": "Toujours privé",
    "zh": "始终为私密",
    "ja": "常に非公開",
    "pt": "Sempre privado",
    "ko": "항상 비공개",
    "tr": "Her zaman gizli"
  },
  "Group preview": {
    "es": "Vista previa del grupo",
    "fr": "Aperçu du groupe",
    "zh": "群组预览",
    "ja": "グループのプレビュー",
    "pt": "Prévia do grupo",
    "ko": "그룹 미리보기",
    "tr": "Grup önizlemesi"
  },
  "Cancel": {
    "es": "Cancelar",
    "fr": "Annuler",
    "zh": "取消",
    "ja": "キャンセル",
    "pt": "Cancelar",
    "ko": "취소",
    "tr": "İptal"
  },
  "Confirm": {
    "es": "Confirmar",
    "fr": "Confirmer",
    "zh": "确认",
    "ja": "確認",
    "pt": "Confirmar",
    "ko": "확인",
    "tr": "Onayla"
  },
  "Back": {
    "es": "Atrás",
    "fr": "Retour",
    "zh": "返回",
    "ja": "戻る",
    "pt": "Voltar",
    "ko": "뒤로",
    "tr": "Geri"
  },
  "Could not create group. Please try again.": {
    "es": "No se pudo crear el grupo. Inténtalo de nuevo.",
    "fr": "Impossible de créer le groupe. Réessayez.",
    "zh": "无法创建群组。请重试。",
    "ja": "グループを作成できませんでした。もう一度お試しください。",
    "pt": "Não foi possível criar o grupo. Tente novamente.",
    "ko": "그룹을 만들 수 없습니다. 다시 시도하세요.",
    "tr": "Grup oluşturulamadı. Tekrar deneyin."
  },
  "Could not load groups.": {
    "es": "No se pudieron cargar los grupos.",
    "fr": "Impossible de charger les groupes.",
    "zh": "无法加载群组。",
    "ja": "グループを読み込めませんでした。",
    "pt": "Não foi possível carregar os grupos.",
    "ko": "그룹을 불러오지 못했습니다.",
    "tr": "Gruplar yüklenemedi."
  },
  "Could not load group messages.": {
    "es": "No se pudieron cargar los mensajes del grupo.",
    "fr": "Impossible de charger les messages du groupe.",
    "zh": "无法加载群组消息。",
    "ja": "グループメッセージを読み込めませんでした。",
    "pt": "Não foi possível carregar as mensagens do grupo.",
    "ko": "그룹 메시지를 불러오지 못했습니다.",
    "tr": "Grup mesajları yüklenemedi."
  },
  "Could not load group members.": {
    "es": "No se pudieron cargar los miembros del grupo.",
    "fr": "Impossible de charger les membres du groupe.",
    "zh": "无法加载群组成员。",
    "ja": "グループメンバーを読み込めませんでした。",
    "pt": "Não foi possível carregar os membros do grupo.",
    "ko": "그룹 구성원을 불러오지 못했습니다.",
    "tr": "Grup üyeleri yüklenemedi."
  },
  "Could not remove reaction.": {
    "es": "No se pudo quitar la reacción.",
    "fr": "Impossible de supprimer la réaction.",
    "zh": "无法移除回应。",
    "ja": "リアクションを削除できませんでした。",
    "pt": "Não foi possível remover a reação.",
    "ko": "반응을 삭제하지 못했습니다.",
    "tr": "Tepki kaldırılamadı."
  },
  "Could not change reaction.": {
    "es": "No se pudo cambiar la reacción.",
    "fr": "Impossible de modifier la réaction.",
    "zh": "无法更改回应。",
    "ja": "リアクションを変更できませんでした。",
    "pt": "Não foi possível alterar a reação.",
    "ko": "반응을 변경하지 못했습니다.",
    "tr": "Tepki değiştirilemedi."
  },
  "Could not add reaction.": {
    "es": "No se pudo añadir la reacción.",
    "fr": "Impossible d’ajouter la réaction.",
    "zh": "无法添加回应。",
    "ja": "リアクションを追加できませんでした。",
    "pt": "Não foi possível adicionar a reação.",
    "ko": "반응을 추가하지 못했습니다.",
    "tr": "Tepki eklenemedi."
  },
  "Could not update pinned message.": {
    "es": "No se pudo actualizar el mensaje fijado.",
    "fr": "Impossible de mettre à jour le message épinglé.",
    "zh": "无法更新置顶消息。",
    "ja": "固定メッセージを更新できませんでした。",
    "pt": "Não foi possível atualizar a mensagem fixada.",
    "ko": "고정 메시지를 업데이트하지 못했습니다.",
    "tr": "Sabitlenmiş mesaj güncellenemedi."
  },
  "Delete this group message?": {
    "es": "¿Eliminar este mensaje del grupo?",
    "fr": "Supprimer ce message du groupe ?",
    "zh": "确定删除这条群组消息吗？",
    "ja": "このグループメッセージを削除しますか？",
    "pt": "Excluir esta mensagem do grupo?",
    "ko": "이 그룹 메시지를 삭제하시겠습니까?",
    "tr": "Bu grup mesajı silinsin mi?"
  },
  "Could not delete message.": {
    "es": "No se pudo eliminar el mensaje.",
    "fr": "Impossible de supprimer le message.",
    "zh": "无法删除消息。",
    "ja": "メッセージを削除できませんでした。",
    "pt": "Não foi possível excluir a mensagem.",
    "ko": "메시지를 삭제하지 못했습니다.",
    "tr": "Mesaj silinemedi."
  },
  "Choose a valid image up to 8 MB.": {
    "es": "Elige una imagen válida de hasta 8 MB.",
    "fr": "Choisissez une image valide de 8 Mo maximum.",
    "zh": "请选择不超过 8 MB 的有效图片。",
    "ja": "8 MB 以下の有効な画像を選択してください。",
    "pt": "Escolha uma imagem válida de até 8 MB.",
    "ko": "8MB 이하의 올바른 이미지를 선택하세요.",
    "tr": "En fazla 8 MB boyutunda geçerli bir görsel seçin."
  },
  "Only the group owner can delete this group.": {
    "es": "Solo el propietario del grupo puede eliminarlo.",
    "fr": "Seul le propriétaire du groupe peut le supprimer.",
    "zh": "只有群组所有者可以删除此群组。",
    "ja": "グループを削除できるのはオーナーのみです。",
    "pt": "Somente o proprietário do grupo pode excluí-lo.",
    "ko": "그룹 소유자만 이 그룹을 삭제할 수 있습니다.",
    "tr": "Bu grubu yalnızca grup sahibi silebilir."
  },
  "Could not load friends. Please refresh and try again.": {
    "es": "No se pudieron cargar los amigos. Actualiza la página e inténtalo de nuevo.",
    "fr": "Impossible de charger les amis. Actualisez la page et réessayez.",
    "zh": "无法加载好友列表。请刷新页面后重试。",
    "ja": "友達を読み込めませんでした。ページを更新して再試行してください。",
    "pt": "Não foi possível carregar os amigos. Atualize a página e tente novamente.",
    "ko": "친구를 불러오지 못했습니다. 페이지를 새로고침하고 다시 시도하세요.",
    "tr": "Arkadaşlar yüklenemedi. Sayfayı yenileyip tekrar deneyin."
  },
  "Audio recording is not supported in this browser.": {
    "es": "Este navegador no admite la grabación de audio.",
    "fr": "L’enregistrement audio n’est pas pris en charge par ce navigateur.",
    "zh": "此浏览器不支持音频录制。",
    "ja": "このブラウザーは音声録音に対応していません。",
    "pt": "A gravação de áudio não é compatível com este navegador.",
    "ko": "이 브라우저는 오디오 녹음을 지원하지 않습니다.",
    "tr": "Bu tarayıcı ses kaydını desteklemiyor."
  },
  "Allow microphone access to record a voice message.": {
    "es": "Permite el acceso al micrófono para grabar un mensaje de voz.",
    "fr": "Autorisez l’accès au microphone pour enregistrer un message vocal.",
    "zh": "请允许访问麦克风以录制语音消息。",
    "ja": "音声メッセージを録音するにはマイクへのアクセスを許可してください。",
    "pt": "Permita o acesso ao microfone para gravar uma mensagem de voz.",
    "ko": "음성 메시지를 녹음하려면 마이크 접근을 허용하세요.",
    "tr": "Sesli mesaj kaydetmek için mikrofon erişimine izin verin."
  },
  "Could not send message.": {
    "es": "No se pudo enviar el mensaje.",
    "fr": "Impossible d’envoyer le message.",
    "zh": "无法发送消息。",
    "ja": "メッセージを送信できませんでした。",
    "pt": "Não foi possível enviar a mensagem.",
    "ko": "메시지를 보내지 못했습니다.",
    "tr": "Mesaj gönderilemedi."
  },
  "Could not load your followers.": {
    "es": "No se pudieron cargar tus seguidores.",
    "fr": "Impossible de charger vos abonnés.",
    "zh": "无法加载关注者列表。",
    "ja": "フォロワーを読み込めませんでした。",
    "pt": "Não foi possível carregar seus seguidores.",
    "ko": "팔로워를 불러오지 못했습니다.",
    "tr": "Takipçileriniz yüklenemedi."
  },
  "Could not check block status. Please try again.": {
    "es": "No se pudo comprobar el estado del bloqueo. Inténtalo de nuevo.",
    "fr": "Impossible de vérifier le statut du blocage. Réessayez.",
    "zh": "无法检查屏蔽状态。请重试。",
    "ja": "ブロック状態を確認できませんでした。もう一度お試しください。",
    "pt": "Não foi possível verificar o bloqueio. Tente novamente.",
    "ko": "차단 상태를 확인하지 못했습니다. 다시 시도하세요.",
    "tr": "Engelleme durumu kontrol edilemedi. Tekrar deneyin."
  },
  "Back to groups": {
    "es": "Volver a los grupos",
    "fr": "Retour aux groupes",
    "zh": "返回群组",
    "ja": "グループに戻る",
    "pt": "Voltar aos grupos",
    "ko": "그룹으로 돌아가기",
    "tr": "Gruplara dön"
  },
  "Back to chat": {
    "es": "Volver al chat",
    "fr": "Retour à la discussion",
    "zh": "返回聊天",
    "ja": "チャットに戻る",
    "pt": "Voltar ao chat",
    "ko": "채팅으로 돌아가기",
    "tr": "Sohbete dön"
  },
  "Loading friends...": {
    "es": "Cargando amigos...",
    "fr": "Chargement des amis...",
    "zh": "正在加载好友...",
    "ja": "友達を読み込んでいます...",
    "pt": "Carregando amigos...",
    "ko": "친구를 불러오는 중...",
    "tr": "Arkadaşlar yükleniyor..."
  },
  "No friends available yet": {
    "es": "Aún no hay amigos disponibles",
    "fr": "Aucun ami disponible pour le moment",
    "zh": "目前没有可用好友",
    "ja": "利用できる友達はまだいません",
    "pt": "Ainda não há amigos disponíveis",
    "ko": "아직 사용 가능한 친구가 없습니다",
    "tr": "Henüz kullanılabilir arkadaş yok"
  },
  "Find any user by their username.": {
    "es": "Encuentra a cualquier usuario por su nombre de usuario.",
    "fr": "Trouvez n’importe quel utilisateur avec son nom d’utilisateur.",
    "zh": "通过用户名查找任何用户。",
    "ja": "ユーザー名でユーザーを検索できます。",
    "pt": "Encontre qualquer usuário pelo nome de usuário.",
    "ko": "사용자 이름으로 모든 사용자를 찾을 수 있습니다.",
    "tr": "Herhangi bir kullanıcıyı kullanıcı adıyla bulun."
  },
  "Enter at least 2 characters to search.": {
    "es": "Introduce al menos 2 caracteres para buscar.",
    "fr": "Saisissez au moins 2 caractères pour rechercher.",
    "zh": "请输入至少两个字符进行搜索。",
    "ja": "検索するには2文字以上入力してください。",
    "pt": "Digite pelo menos 2 caracteres para pesquisar.",
    "ko": "검색하려면 최소 2자를 입력하세요.",
    "tr": "Aramak için en az 2 karakter girin."
  },
  "No results found.": {
    "es": "No se encontraron resultados.",
    "fr": "Aucun résultat trouvé.",
    "zh": "未找到结果。",
    "ja": "検索結果がありません。",
    "pt": "Nenhum resultado encontrado.",
    "ko": "검색 결과가 없습니다.",
    "tr": "Sonuç bulunamadı."
  },
  "Working...": {
    "es": "Procesando...",
    "fr": "Traitement en cours...",
    "zh": "正在处理...",
    "ja": "処理中...",
    "pt": "Processando...",
    "ko": "처리 중...",
    "tr": "İşleniyor..."
  },
  "Loading attachment...": {
    "es": "Cargando archivo adjunto...",
    "fr": "Chargement de la pièce jointe...",
    "zh": "正在加载附件...",
    "ja": "添付ファイルを読み込んでいます...",
    "pt": "Carregando anexo...",
    "ko": "첨부 파일을 불러오는 중...",
    "tr": "Ek yükleniyor..."
  },
  "React ": {
    "es": "Reaccionar ",
    "fr": "Réagir ",
    "zh": "回应 ",
    "ja": "リアクション ",
    "pt": "Reagir ",
    "ko": "반응 ",
    "tr": "Tepki "
  },
  "More reactions": {
    "es": "Más reacciones",
    "fr": "Plus de réactions",
    "zh": "更多回应",
    "ja": "その他のリアクション",
    "pt": "Mais reações",
    "ko": "더 많은 반응",
    "tr": "Daha fazla tepki"
  },
  "Unpin": {
    "es": "Desfijar",
    "fr": "Désépingler",
    "zh": "取消置顶",
    "ja": "固定を解除",
    "pt": "Desafixar",
    "ko": "고정 해제",
    "tr": "Sabitlemeyi kaldır"
  },
  "Pin": {
    "es": "Fijar",
    "fr": "Épingler",
    "zh": "置顶",
    "ja": "固定",
    "pt": "Fixar",
    "ko": "고정",
    "tr": "Sabitle"
  },
  "Delete": {
    "es": "Eliminar",
    "fr": "Supprimer",
    "zh": "删除",
    "ja": "削除",
    "pt": "Excluir",
    "ko": "삭제",
    "tr": "Sil"
  },
  "Stop recording": {
    "es": "Detener grabación",
    "fr": "Arrêter l’enregistrement",
    "zh": "停止录音",
    "ja": "録音を停止",
    "pt": "Parar gravação",
    "ko": "녹음 중지",
    "tr": "Kaydı durdur"
  },
  "Recording audio...": {
    "es": "Grabando audio...",
    "fr": "Enregistrement audio...",
    "zh": "正在录音...",
    "ja": "録音中...",
    "pt": "Gravando áudio...",
    "ko": "오디오 녹음 중...",
    "tr": "Ses kaydediliyor..."
  },
  "Search all members": {
    "es": "Buscar a todos los miembros",
    "fr": "Rechercher tous les membres",
    "zh": "搜索所有成员",
    "ja": "すべてのメンバーを検索",
    "pt": "Pesquisar todos os membros",
    "ko": "모든 멤버 검색",
    "tr": "Tüm üyeleri ara"
  },
  "Choose friends below, or search for any other LIVORA account.": {
    "es": "Elige amigos abajo o busca cualquier otra cuenta de LIVORA.",
    "fr": "Choisissez des amis ci-dessous ou recherchez un autre compte LIVORA.",
    "zh": "从下方选择好友，或搜索其他 LIVORA 账户。",
    "ja": "下から友達を選ぶか、他のLIVORAアカウントを検索してください。",
    "pt": "Escolha amigos abaixo ou pesquise qualquer outra conta LIVORA.",
    "ko": "아래에서 친구를 선택하거나 다른 LIVORA 계정을 검색하세요.",
    "tr": "Aşağıdan arkadaşlarınızı seçin veya başka bir LIVORA hesabı arayın."
  },
  "Searching...": {
    "es": "Buscando...",
    "fr": "Recherche...",
    "zh": "正在搜索...",
    "ja": "検索中...",
    "pt": "Pesquisando...",
    "ko": "검색 중...",
    "tr": "Aranıyor..."
  },
  "Create your group": {
    "es": "Crea tu grupo",
    "fr": "Créez votre groupe",
    "zh": "创建你的群组",
    "ja": "グループを作成",
    "pt": "Crie seu grupo",
    "ko": "그룹 만들기",
    "tr": "Grubunuzu oluşturun"
  },
  "Choose a name and add details and members.": {
    "es": "Elige un nombre y añade detalles y miembros.",
    "fr": "Choisissez un nom et ajoutez des détails et des membres.",
    "zh": "选择名称并添加详细信息和成员。",
    "ja": "名前を付けて詳細とメンバーを追加してください。",
    "pt": "Escolha um nome e adicione detalhes e membros.",
    "ko": "이름을 정하고 세부 정보와 멤버를 추가하세요.",
    "tr": "Bir ad seçin, ayrıntıları ve üyeleri ekleyin."
  },
  "Group description (optional)": {
    "es": "Descripción del grupo (opcional)",
    "fr": "Description du groupe (facultatif)",
    "zh": "群组描述（可选）",
    "ja": "グループの説明（任意）",
    "pt": "Descrição do grupo (opcional)",
    "ko": "그룹 설명(선택 사항)",
    "tr": "Grup açıklaması (isteğe bağlı)"
  },
  "Group is private. Only members can view its conversations and content.": {
    "es": "Este grupo es privado. Solo sus miembros pueden ver las conversaciones y el contenido.",
    "fr": "Ce groupe est privé. Seuls ses membres peuvent voir les conversations et le contenu.",
    "zh": "此群组为私密群组，只有成员可以查看对话和内容。",
    "ja": "このグループは非公開です。メンバーのみが会話やコンテンツを閲覧できます。",
    "pt": "Este grupo é privado. Apenas os membros podem ver as conversas e o conteúdo.",
    "ko": "이 그룹은 비공개입니다. 멤버만 대화와 콘텐츠를 볼 수 있습니다.",
    "tr": "Bu grup gizlidir. Yalnızca üyeler konuşmaları ve içerikleri görebilir."
  },
  "Creating...": {
    "es": "Creando...",
    "fr": "Création...",
    "zh": "正在创建...",
    "ja": "作成中...",
    "pt": "Criando...",
    "ko": "만드는 중...",
    "tr": "Oluşturuluyor..."
  },
  "Create group": {
    "es": "Crear grupo",
    "fr": "Créer un groupe",
    "zh": "创建群组",
    "ja": "グループを作成",
    "pt": "Criar grupo",
    "ko": "그룹 만들기",
    "tr": "Grup oluştur"
  },
  "Warning: a block exists with a group member": {
    "es": "Aviso: existe un bloqueo con un miembro del grupo",
    "fr": "Attention : un blocage existe avec un membre du groupe",
    "zh": "警告：与群组成员存在屏蔽关系",
    "ja": "警告：グループメンバーとの間にブロック関係があります",
    "pt": "Aviso: há um bloqueio com um membro do grupo",
    "ko": "경고: 그룹 멤버와 차단 관계가 있습니다",
    "tr": "Uyarı: Bir grup üyesiyle engelleme ilişkisi var"
  },
  "Continue and add": {
    "es": "Continuar y añadir",
    "fr": "Continuer et ajouter",
    "zh": "继续并添加",
    "ja": "続行して追加",
    "pt": "Continuar e adicionar",
    "ko": "계속하고 추가",
    "tr": "Devam et ve ekle"
  },
  "Leave this group?": {
    "es": "¿Salir de este grupo?",
    "fr": "Quitter ce groupe ?",
    "zh": "确定退出此群组吗？",
    "ja": "このグループから退出しますか？",
    "pt": "Sair deste grupo?",
    "ko": "이 그룹을 나가시겠습니까?",
    "tr": "Bu gruptan ayrılmak istiyor musunuz?"
  },
  "Group membership": {
    "es": "Pertenencia al grupo",
    "fr": "Adhésion au groupe",
    "zh": "群组成员身份",
    "ja": "グループメンバーシップ",
    "pt": "Participação no grupo",
    "ko": "그룹 멤버십",
    "tr": "Grup üyeliği"
  },
  "Delete group permanently?": {
    "es": "¿Eliminar el grupo permanentemente?",
    "fr": "Supprimer définitivement le groupe ?",
    "zh": "确定永久删除群组吗？",
    "ja": "グループを完全に削除しますか？",
    "pt": "Excluir o grupo permanentemente?",
    "ko": "그룹을 영구적으로 삭제하시겠습니까?",
    "tr": "Grup kalıcı olarak silinsin mi?"
  },
  "Group · Permanent deletion": {
    "es": "Grupo · Eliminación permanente",
    "fr": "Groupe · Suppression définitive",
    "zh": "群组 · 永久删除",
    "ja": "グループ · 完全削除",
    "pt": "Grupo · Exclusão permanente",
    "ko": "그룹 · 영구 삭제",
    "tr": "Grup · Kalıcı silme"
  },
  "Remove member?": {
    "es": "¿Eliminar al miembro?",
    "fr": "Retirer ce membre ?",
    "zh": "确定移除此成员吗？",
    "ja": "メンバーを削除しますか？",
    "pt": "Remover membro?",
    "ko": "멤버를 삭제하시겠습니까?",
    "tr": "Üye kaldırılsın mı?"
  },
  "Promote to admin?": {
    "es": "¿Ascender a administrador?",
    "fr": "Promouvoir comme administrateur ?",
    "zh": "确定将其提升为管理员吗？",
    "ja": "管理者に昇格しますか？",
    "pt": "Promover a administrador?",
    "ko": "관리자로 승격하시겠습니까?",
    "tr": "Yönetici olarak yükseltmek istiyor musunuz?"
  },
  "Change admin to member?": {
    "es": "¿Cambiar administrador a miembro?",
    "fr": "Rétrograder l’administrateur en membre ?",
    "zh": "确定将管理员改为成员吗？",
    "ja": "管理者をメンバーに変更しますか？",
    "pt": "Alterar administrador para membro?",
    "ko": "관리자를 멤버로 변경하시겠습니까?",
    "tr": "Yöneticiyi üyeye dönüştürmek istiyor musunuz?"
  },
  "Could not complete the action. Check permissions.": {"es":"No se pudo completar la acción. Comprueba los permisos.","fr":"Impossible d’effectuer cette action. Vérifiez les autorisations.","zh":"无法完成此操作。请检查权限。","ja":"操作を完了できませんでした。権限を確認してください。","pt":"Não foi possível concluir a ação. Verifique as permissões.","ko":"작업을 완료할 수 없습니다. 권한을 확인하세요.","tr":"İşlem tamamlanamadı. İzinlerinizi kontrol edin."},
  "Could not delete the group. Make sure you are the owner.": {"es":"No se pudo eliminar el grupo. Asegúrate de ser el propietario.","fr":"Impossible de supprimer le groupe. Vérifiez que vous en êtes propriétaire.","zh":"无法删除群组。请确认你是群主。","ja":"グループを削除できませんでした。オーナーであることを確認してください。","pt":"Não foi possível excluir o grupo. Confirme que você é o proprietário.","ko":"그룹을 삭제할 수 없습니다. 소유자인지 확인하세요.","tr":"Grup silinemedi. Sahibi olduğunuzdan emin olun."},
  "The owner cannot leave until another member is added.": {"es":"El propietario no puede salir hasta que se añada otro miembro.","fr":"Le propriétaire ne peut pas quitter le groupe avant l’ajout d’un autre membre.","zh":"添加其他成员之前，群主不能退出群组。","ja":"別のメンバーが追加されるまで、オーナーはグループを退出できません。","pt":"O proprietário não pode sair até que outro membro seja adicionado.","ko":"다른 멤버가 추가되기 전에는 소유자가 그룹을 나갈 수 없습니다.","tr":"Başka bir üye eklenmeden grup sahibi ayrılamaz."},
  "Could not leave the group. Please try again.": {"es":"No se pudo salir del grupo. Inténtalo de nuevo.","fr":"Impossible de quitter le groupe. Réessayez.","zh":"无法退出群组。请重试。","ja":"グループを退出できませんでした。もう一度お試しください。","pt":"Não foi possível sair do grupo. Tente novamente.","ko":"그룹에서 나갈 수 없습니다. 다시 시도하세요.","tr":"Gruptan çıkılamadı. Tekrar deneyin."},
  "Could not load friend profiles.": {"es":"No se pudieron cargar los perfiles de amigos.","fr":"Impossible de charger les profils des amis.","zh":"无法加载好友资料。","ja":"友達のプロフィールを読み込めませんでした。","pt":"Não foi possível carregar os perfis dos amigos.","ko":"친구 프로필을 불러오지 못했습니다.","tr":"Arkadaş profilleri yüklenemedi."},
  "Group created, but the photo could not be saved. You can add it later.": {"es":"El grupo se creó, pero no se pudo guardar la foto. Puedes añadirla más tarde.","fr":"Le groupe a été créé, mais la photo n’a pas pu être enregistrée. Vous pourrez l’ajouter plus tard.","zh":"群组已创建，但照片无法保存。你可以稍后添加。","ja":"グループは作成されましたが、写真を保存できませんでした。後から追加できます。","pt":"O grupo foi criado, mas não foi possível salvar a foto. Você pode adicioná-la depois.","ko":"그룹이 생성되었지만 사진을 저장하지 못했습니다. 나중에 추가할 수 있습니다.","tr":"Grup oluşturuldu ancak fotoğraf kaydedilemedi. Daha sonra ekleyebilirsiniz."},
  "Group created, but some members could not be added. You can add them from the group.": {"es":"El grupo se creó, pero no se pudo añadir a algunos miembros. Puedes añadirlos desde el grupo.","fr":"Le groupe a été créé, mais certains membres n’ont pas pu être ajoutés. Vous pourrez les ajouter depuis le groupe.","zh":"群组已创建，但部分成员无法添加。你可以在群组内添加他们。","ja":"グループは作成されましたが、一部のメンバーを追加できませんでした。グループ内から追加できます。","pt":"O grupo foi criado, mas alguns membros não puderam ser adicionados. Você pode adicioná-los pelo grupo.","ko":"그룹이 생성되었지만 일부 멤버를 추가하지 못했습니다. 그룹에서 추가할 수 있습니다.","tr":"Grup oluşturuldu ancak bazı üyeler eklenemedi. Onları grubun içinden ekleyebilirsiniz."},
  "Maximum file size is 25 MB.": {"es":"El tamaño máximo del archivo es de 25 MB.","fr":"La taille maximale du fichier est de 25 Mo.","zh":"文件大小上限为 25 MB。","ja":"ファイルの最大サイズは25 MBです。","pt":"O tamanho máximo do arquivo é 25 MB.","ko":"최대 파일 크기는 25MB입니다.","tr":"Maksimum dosya boyutu 25 MB."},
  "Could not send attachment. Please try again.": {"es":"No se pudo enviar el archivo adjunto. Inténtalo de nuevo.","fr":"Impossible d’envoyer la pièce jointe. Réessayez.","zh":"无法发送附件。请重试。","ja":"添付ファイルを送信できませんでした。もう一度お試しください。","pt":"Não foi possível enviar o anexo. Tente novamente.","ko":"첨부 파일을 보낼 수 없습니다. 다시 시도하세요.","tr":"Ek gönderilemedi. Tekrar deneyin."},
  "Could not load follower profiles.": {"es":"No se pudieron cargar los perfiles de seguidores.","fr":"Impossible de charger les profils des abonnés.","zh":"无法加载关注者资料。","ja":"フォロワーのプロフィールを読み込めませんでした。","pt":"Não foi possível carregar os perfis dos seguidores.","ko":"팔로워 프로필을 불러오지 못했습니다.","tr":"Takipçi profilleri yüklenemedi."},
  "Could not add member. Check your group permissions.": {"es":"No se pudo añadir al miembro. Comprueba los permisos del grupo.","fr":"Impossible d’ajouter ce membre. Vérifiez les autorisations du groupe.","zh":"无法添加成员。请检查群组权限。","ja":"メンバーを追加できませんでした。グループの権限を確認してください。","pt":"Não foi possível adicionar o membro. Verifique as permissões do grupo.","ko":"멤버를 추가할 수 없습니다. 그룹 권한을 확인하세요.","tr":"Üye eklenemedi. Grup izinlerinizi kontrol edin."},
  "Unsupported image or larger than 8 MB.": {"es":"La imagen no es compatible o supera los 8 MB.","fr":"Image non prise en charge ou supérieure à 8 Mo.","zh":"图片格式不受支持或超过 8 MB。","ja":"対応していない画像形式、または8 MBを超えています。","pt":"Imagem não compatível ou maior que 8 MB.","ko":"지원하지 않는 이미지이거나 8MB를 초과합니다.","tr":"Desteklenmeyen görsel veya 8 MB'den büyük."},
  "Demote": {"es":"Quitar como administrador","fr":"Rétrograder","zh":"撤销管理员","ja":"管理者から降格","pt":"Rebaixar","ko":"관리자 권한 해제","tr":"Yöneticilikten düşür"},
  "Promote": {"es":"Ascender a administrador","fr":"Promouvoir","zh":"提升为管理员","ja":"管理者に昇格","pt":"Promover","ko":"관리자로 승격","tr":"Yönetici yap"},
  "Choose followers to add directly to this group": {"es":"Elige seguidores para añadirlos directamente a este grupo","fr":"Choisissez des abonnés à ajouter directement à ce groupe","zh":"选择要直接添加到此群组的关注者","ja":"このグループに直接追加するフォロワーを選択","pt":"Escolha seguidores para adicionar diretamente a este grupo","ko":"이 그룹에 바로 추가할 팔로워를 선택하세요","tr":"Bu gruba doğrudan eklenecek takipçileri seçin"},
  "People who follow you will appear here so you can add them easily.": {"es":"Las personas que te siguen aparecerán aquí para que puedas añadirlas fácilmente.","fr":"Les personnes qui vous suivent apparaîtront ici pour que vous puissiez les ajouter facilement.","zh":"关注你的人会显示在这里，方便你添加。","ja":"あなたをフォローしている人がここに表示され、簡単に追加できます。","pt":"As pessoas que seguem você aparecerão aqui para facilitar a adição.","ko":"나를 팔로우하는 사람들이 여기에 표시되어 쉽게 추가할 수 있습니다.","tr":"Seni takip eden kişiler burada görünür ve kolayca ekleyebilirsin."},
  "User": {"es":"Usuario","fr":"Utilisateur","zh":"用户","ja":"ユーザー","pt":"Usuário","ko":"사용자","tr":"Kullanıcı"},
  "Pinned attachment": {"es":"Archivo adjunto fijado","fr":"Pièce jointe épinglée","zh":"已置顶的附件","ja":"ピン留めされた添付ファイル","pt":"Anexo fixado","ko":"고정된 첨부 파일","tr":"Sabitlenmiş ek"},
  "Pinned": {"es":"Fijado","fr":"Épinglé","zh":"已置顶","ja":"ピン留め済み","pt":"Fixado","ko":"고정됨","tr":"Sabitlendi"},
  "Search by name or username...": {"es":"Buscar por nombre o nombre de usuario...","fr":"Rechercher par nom ou nom d’utilisateur...","zh":"按姓名或用户名搜索...","ja":"名前またはユーザー名で検索...","pt":"Pesquisar por nome ou nome de usuário...","ko":"이름 또는 사용자 이름으로 검색...","tr":"İsim veya kullanıcı adına göre ara..."},
  "accounts": {"es":"cuentas","fr":"comptes","zh":"个账户","ja":"件のアカウント","pt":"contas","ko":"개 계정","tr":"hesap"},
  "No friends were found in your follow list.": {"es":"No se encontraron amigos en tu lista de seguidos.","fr":"Aucun ami n’a été trouvé dans votre liste d’abonnements.","zh":"在你的关注列表中没有找到好友。","ja":"フォローリストに友達が見つかりませんでした。","pt":"Nenhum amigo foi encontrado na sua lista de seguindo.","ko":"팔로잉 목록에서 친구를 찾을 수 없습니다.","tr":"Takip listenizde arkadaş bulunamadı."},
  "No matching accounts.": {"es":"No hay cuentas coincidentes.","fr":"Aucun compte correspondant.","zh":"没有匹配的账户。","ja":"一致するアカウントはありません。","pt":"Nenhuma conta correspondente.","ko":"일치하는 계정이 없습니다.","tr":"Eşleşen hesap yok."},
  "Image must be 8 MB or smaller.": {"es":"La imagen debe tener un tamaño máximo de 8 MB.","fr":"L’image doit faire 8 Mo maximum.","zh":"图片大小不得超过 8 MB。","ja":"画像は8 MB以下である必要があります。","pt":"A imagem deve ter no máximo 8 MB.","ko":"이미지 크기는 8MB 이하여야 합니다.","tr":"Görsel 8 MB veya daha küçük olmalıdır."},
  "Add group photo (optional)": {"es":"Añadir foto del grupo (opcional)","fr":"Ajouter une photo de groupe (facultatif)","zh":"添加群组照片（可选）","ja":"グループ写真を追加（任意）","pt":"Adicionar foto do grupo (opcional)","ko":"그룹 사진 추가(선택 사항)","tr":"Grup fotoğrafı ekle (isteğe bağlı)"},
  "Enter group name...": {"es":"Introduce el nombre del grupo...","fr":"Saisissez le nom du groupe...","zh":"输入群组名称...","ja":"グループ名を入力...","pt":"Digite o nome do grupo...","ko":"그룹 이름 입력...","tr":"Grup adını girin..."},
  "What is this group about?": {"es":"¿De qué trata este grupo?","fr":"De quoi parle ce groupe ?","zh":"这个群组是关于什么的？","ja":"このグループの説明を入力してください","pt":"Sobre o que é este grupo?","ko":"이 그룹은 어떤 주제인가요?","tr":"Bu grup ne hakkında?"},
  "Tap search to choose friends or any member": {"es":"Toca buscar para elegir amigos o cualquier miembro","fr":"Appuyez sur rechercher pour choisir des amis ou un membre","zh":"点击搜索以选择好友或任何成员","ja":"検索をタップして友達やメンバーを選択","pt":"Toque em pesquisar para escolher amigos ou qualquer membro","ko":"검색을 눌러 친구나 다른 멤버를 선택하세요","tr":"Arkadaşları veya herhangi bir üyeyi seçmek için ara'ya dokun"},
  "selected": {"es":"seleccionados","fr":"sélectionné(s)","zh":"已选择","ja":"選択済み","pt":"selecionado(s)","ko":"선택됨","tr":"seçildi"},
  "This group is private. Only members can view its conversations and content.": {"es":"Este grupo es privado. Solo los miembros pueden ver sus conversaciones y contenido.","fr":"Ce groupe est privé. Seuls ses membres peuvent voir les conversations et le contenu.","zh":"此群组为私人群组，只有成员可以查看对话和内容。","ja":"このグループは非公開です。会話やコンテンツを閲覧できるのはメンバーのみです。","pt":"Este grupo é privado. Somente os membros podem ver as conversas e o conteúdo.","ko":"이 그룹은 비공개입니다. 멤버만 대화와 콘텐츠를 볼 수 있습니다.","tr":"Bu grup özeldir. Sohbetleri ve içerikleri yalnızca üyeler görebilir."},
  "No description": {"es":"Sin descripción","fr":"Aucune description","zh":"暂无描述","ja":"説明はありません","pt":"Sem descrição","ko":"설명 없음","tr":"Açıklama yok"},
  "members (including you)": {"es":"miembros (incluyéndote)","fr":"membres (vous compris)","zh":"名成员（包括你）","ja":"人のメンバー（あなたを含む）","pt":"membros (incluindo você)","ko":"명(본인 포함)","tr":"üye (sen dahil)"},
  "You can continue and add this person, but these accounts have a block relationship with a group member:": {"es":"Puedes continuar y añadir a esta persona, pero estas cuentas tienen una relación de bloqueo con un miembro del grupo:","fr":"Vous pouvez continuer et ajouter cette personne, mais ces comptes ont un lien de blocage avec un membre du groupe :","zh":"你可以继续添加此人，但以下账户与群组成员之间存在屏蔽关系：","ja":"このユーザーを追加できますが、次のアカウントはグループメンバーとのブロック関係があります：","pt":"Você pode continuar e adicionar esta pessoa, mas estas contas têm uma relação de bloqueio com um membro do grupo:","ko":"계속해서 이 사람을 추가할 수 있지만, 다음 계정은 그룹 멤버와 차단 관계입니다:","tr":"Bu kişiyi ekleyebilirsiniz ancak aşağıdaki hesapların bir grup üyesiyle engelleme ilişkisi var:"},
  "Adding...": {"es":"Añadiendo...","fr":"Ajout en cours...","zh":"正在添加...","ja":"追加中...","pt":"Adicionando...","ko":"추가 중...","tr":"Ekleniyor..."},
  "Ownership will transfer to the longest-serving admin, or member if there is no admin. You cannot leave if you are the only member.": {"es":"Al salir, la propiedad se transferirá al administrador con más antigüedad o, si no hay administradores, al miembro más antiguo. No puedes salir si eres el único miembro.","fr":"À votre départ, la propriété sera transférée à l’administrateur présent depuis le plus longtemps ou, à défaut, au membre le plus ancien. Vous ne pouvez pas partir si vous êtes le seul membre.","zh":"你退出后，所有权将自动转移给任职时间最长的管理员；如果没有管理员，则转移给最早加入的成员。若你是唯一成员，则无法退出。","ja":"退出すると、最も在籍期間の長い管理者に所有権が移ります。管理者がいない場合は最も古いメンバーに移ります。唯一のメンバーである場合は退出できません。","pt":"Ao sair, a propriedade será transferida ao administrador mais antigo ou, se não houver administrador, ao membro mais antigo. Você não pode sair se for o único membro.","ko":"나가면 가장 오래 활동한 관리자에게 소유권이 이전되며, 관리자가 없으면 가장 오래된 멤버에게 이전됩니다. 유일한 멤버라면 나갈 수 없습니다.","tr":"Ayrıldığınızda sahiplik en uzun süredir bulunan yöneticiye, yönetici yoksa en eski üyeye aktarılır. Tek üyeyseniz ayrılamazsınız."},
  "You will be removed from the group and will no longer be able to participate unless added again.": {"es":"Se te eliminará del grupo y no podrás participar de nuevo a menos que te añadan.","fr":"Vous serez retiré du groupe et ne pourrez plus participer à moins d’être ajouté à nouveau.","zh":"你将被移出群组，除非再次被添加，否则无法继续参与。","ja":"あなたはグループから削除され、再追加されない限り参加できなくなります。","pt":"Você será removido do grupo e não poderá participar novamente, a menos que seja adicionado.","ko":"그룹에서 제거되며 다시 추가되지 않는 한 참여할 수 없습니다.","tr":"Gruptan çıkarılacaksınız ve yeniden eklenmediğiniz sürece katılamayacaksınız."},
  "Leave": {"es":"Salir","fr":"Quitter","zh":"退出","ja":"退出","pt":"Sair","ko":"나가기","tr":"Ayrıl"},
  "The group, all its members and messages will be permanently deleted. This action cannot be undone.": {"es":"El grupo, todos sus miembros y mensajes se eliminarán permanentemente. Esta acción no se puede deshacer.","fr":"Le groupe, tous ses membres et ses messages seront définitivement supprimés. Cette action est irréversible.","zh":"群组及其所有成员和消息将被永久删除。此操作无法撤销。","ja":"グループ、すべてのメンバーとメッセージが完全に削除されます。この操作は元に戻せません。","pt":"O grupo, todos os membros e mensagens serão excluídos permanentemente. Esta ação não pode ser desfeita.","ko":"그룹과 모든 멤버 및 메시지가 영구적으로 삭제됩니다. 이 작업은 되돌릴 수 없습니다.","tr":"Grup, tüm üyeleri ve mesajları kalıcı olarak silinecek. Bu işlem geri alınamaz."},
  "Deleting...": {"es":"Eliminando...","fr":"Suppression...","zh":"正在删除...","ja":"削除中...","pt":"Excluindo...","ko":"삭제 중...","tr":"Siliniyor..."},
  "Delete permanently": {"es":"Eliminar permanentemente","fr":"Supprimer définitivement","zh":"永久删除","ja":"完全に削除","pt":"Excluir permanentemente","ko":"영구 삭제","tr":"Kalıcı olarak sil"},
  "This person will no longer be able to participate in this group.": {"es":"Esta persona ya no podrá participar en este grupo.","fr":"Cette personne ne pourra plus participer à ce groupe.","zh":"此人将无法继续参与此群组。","ja":"このユーザーはこのグループに参加できなくなります。","pt":"Esta pessoa não poderá mais participar deste grupo.","ko":"이 사람은 더 이상 이 그룹에 참여할 수 없습니다.","tr":"Bu kişi artık bu gruba katılamayacak."},
  "This member will gain group member management permissions.": {"es":"Este miembro obtendrá permisos para administrar a los miembros del grupo.","fr":"Ce membre obtiendra les droits de gestion des membres du groupe.","zh":"此成员将获得管理群组成员的权限。","ja":"このメンバーにはグループメンバーを管理する権限が付与されます。","pt":"Este membro receberá permissões para gerenciar os membros do grupo.","ko":"이 멤버는 그룹 멤버 관리 권한을 얻게 됩니다.","tr":"Bu üye, grup üyelerini yönetme yetkisi kazanacak."},
  "This person will lose admin permissions and remain a group member.": {"es":"Esta persona perderá los permisos de administrador y seguirá siendo miembro del grupo.","fr":"Cette personne perdra ses droits d’administrateur et restera membre du groupe.","zh":"此人将失去管理员权限，但仍是群组成员。","ja":"このユーザーは管理者権限を失い、グループメンバーとして残ります。","pt":"Esta pessoa perderá as permissões de administrador e continuará como membro do grupo.","ko":"이 사람은 관리자 권한을 잃고 그룹 멤버로 남게 됩니다.","tr":"Bu kişi yönetici yetkilerini kaybedecek ve grup üyesi olarak kalacak."},
};

function translateGroup(language: ChatGroupLanguage, arabic: string, english: string): string {
  if (language === "ar") return arabic;
  if (language === "en") return english;
  return groupTranslations[english]?.[language] || english;
}

export default function ChatGroups({ userId, language, isArabic, createButtonTargetId }: { userId: string; language: ChatGroupLanguage; isArabic: boolean; createButtonTargetId?: string }) {
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [selected, setSelected] = useState<GroupRow | null>(null);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [messageReactions, setMessageReactions] = useState<GroupReaction[]>([]);
  const [expandedReactionPicker, setExpandedReactionPicker] = useState<string | null>(null);
  const reactionEmojis = ["❤️", "😂", "😮", "😢", "👍", "🔥"];
  const extraReactionEmojis = ["😍", "🥰", "😘", "😭", "🤣", "😡", "👏", "🙏", "💯", "🎉", "🥳", "🤔", "😎", "🤩", "💔", "✨", "💚", "🙌", "👀", "🤝", "😴", "🤯", "😅", "🫡"];
  const [profiles, setProfiles] = useState<Record<string, GroupProfile>>({});
  const [draft, setDraft] = useState("");
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [createGroupAvatar, setCreateGroupAvatar] = useState<File | null>(null);
  const [createGroupAvatarPreview, setCreateGroupAvatarPreview] = useState("");
  const [createGroupPeople, setCreateGroupPeople] = useState<GroupProfile[]>([]);
  const [createGroupPeopleLoading, setCreateGroupPeopleLoading] = useState(false);
  const [selectedCreateMemberIds, setSelectedCreateMemberIds] = useState<string[]>([]);
  const [createMemberSearch, setCreateMemberSearch] = useState("");
  const [createMemberResults, setCreateMemberResults] = useState<GroupProfile[]>([]);
  const [createMemberSearchLoading, setCreateMemberSearchLoading] = useState(false);
  const createGroupAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showMemberSearchPage, setShowMemberSearchPage] = useState(false);

  const [showMembers, setShowMembers] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberResults, setMemberResults] = useState<GroupProfile[]>([]);
  const [followerProfiles, setFollowerProfiles] = useState<GroupProfile[]>([]);
  const [followersLoading, setFollowersLoading] = useState(false);
  const [pendingAdd, setPendingAdd] = useState<GroupProfile | null>(null);
  const [pendingManage, setPendingManage] = useState<{ member: GroupMember; action: "remove" | "promote" | "demote" } | null>(null);
  const [pendingDeleteGroup, setPendingDeleteGroup] = useState(false);
  const [pendingLeaveGroup, setPendingLeaveGroup] = useState(false);
  const [blockConflicts, setBlockConflicts] = useState<GroupProfile[]>([]);
  const [showManagement, setShowManagement] = useState(false);
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([]);
  const [myGroupRole, setMyGroupRole] = useState<"owner" | "admin" | "member" | null>(null);
  const [groupAvatarFile, setGroupAvatarFile] = useState<File | null>(null);
  const groupAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const [editGroupName, setEditGroupName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [showGroupActions, setShowGroupActions] = useState(false);
  const [openMessageActions, setOpenMessageActions] = useState<string | null>(null);
  const messageLongPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);

  const loadGroups = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from("chat_group_members")
      .select("group_id, chat_groups(id,name,description,created_by,updated_at,avatar_url)")
      .eq("user_id", userId);
    if (loadError) { console.error("LIVORA group list:", loadError); setError(translateGroup(language, "تعذر تحميل القروبات.", "Could not load groups.")); return; }
    const rows = (data || []).map((row: any) => row.chat_groups).filter(Boolean) as GroupRow[];
    setGroups(rows.sort((a,b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()));
  }, [userId, isArabic]);

  useEffect(() => { void loadGroups(); }, [loadGroups]);

  const loadMessages = useCallback(async (group: GroupRow) => {
    const { data, error: loadError } = await supabase.from("chat_group_messages")
      .select("id,group_id,sender_id,content,created_at,pinned_at,pinned_by")
      .eq("group_id", group.id).order("created_at", { ascending: true }).limit(300);
    if (loadError) { console.error("LIVORA group messages:", loadError); setError(translateGroup(language, "تعذر تحميل رسائل القروب.", "Could not load group messages.")); return; }
    const rows = (data || []) as GroupMessage[];
    setMessages(rows);
    const messageIds = rows.map(row => row.id);
    if (messageIds.length) {
      const { data: reactions, error: reactionsError } = await supabase.from("chat_group_message_reactions").select("id,message_id,user_id,emoji").in("message_id", messageIds);
      if (reactionsError) console.error("LIVORA group reactions:", reactionsError);
      else setMessageReactions((reactions || []) as GroupReaction[]);
    } else setMessageReactions([]);
    const mediaEntries = rows.flatMap(row => {
      if (!row.content.startsWith("LIVORA_CHAT_MEDIA::")) return [];
      try {
        const payload = JSON.parse(row.content.slice("LIVORA_CHAT_MEDIA::".length)) as { path?: unknown };
        return typeof payload.path === "string" && payload.path
          ? [{ messageId: row.id, path: payload.path }]
          : [];
      } catch { return []; }
    });
    if (mediaEntries.length) {
      const paths = [...new Set(mediaEntries.map(entry => entry.path))];
      const { data: signedUrls, error: signedUrlsError } = await supabase.storage
        .from("livora-chat-media")
        .createSignedUrls(paths, 3600);
      if (signedUrlsError) console.error("LIVORA group media signing:", signedUrlsError);
      const urlByPath = new Map<string, string>();
      (signedUrls || []).forEach((entry: any) => {
        if (typeof entry.path === "string" && typeof entry.signedUrl === "string") {
          urlByPath.set(entry.path, entry.signedUrl);
        }
      });
      const signedByMessage = Object.fromEntries(mediaEntries.flatMap(entry => {
        const signedUrl = urlByPath.get(entry.path);
        return signedUrl ? [[entry.messageId, signedUrl]] : [];
      }));
      if (Object.keys(signedByMessage).length) {
        setMediaUrls(current => ({ ...current, ...signedByMessage }));
      }
    }
    const ids = [...new Set(rows.map(row => row.sender_id))];
    if (ids.length) {
      const { data: people } = await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", ids);
      setProfiles(current => ({ ...current, ...Object.fromEntries((people || []).map((p: any) => [p.id,p])) }));
    }
  }, [isArabic]);

  useEffect(() => {
    if (!selected) return;
    void loadMessages(selected);
    const channel = supabase.channel("livora-group-" + selected.id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_group_messages", filter: "group_id=eq." + selected.id }, payload => {
        const message = payload.new as GroupMessage;
        setMessages(current => current.some(item => item.id === message.id) ? current : [...current, message]);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_group_messages", filter: "group_id=eq." + selected.id }, payload => {
        const message = payload.new as GroupMessage;
        setMessages(current => current.map(item => item.id === message.id ? { ...item, ...message } : item));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_group_messages", filter: "group_id=eq." + selected.id }, payload => {
        const oldMessage = payload.old as { id?: string };
        if (oldMessage.id) { setMessages(current => current.filter(item => item.id !== oldMessage.id)); setMessageReactions(current => current.filter(item => item.message_id !== oldMessage.id)); }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_group_message_reactions" }, payload => {
        const reaction = (payload.eventType === "DELETE" ? payload.old : payload.new) as GroupReaction;
        if (!reaction?.message_id) return;
        setMessageReactions(current => payload.eventType === "INSERT"
          ? (current.some(item => item.id === reaction.id) ? current : [...current, reaction])
          : payload.eventType === "DELETE" ? current.filter(item => item.id !== reaction.id) : current);
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [selected?.id, loadMessages]);

  useEffect(() => {
    if (!selected) { setMyGroupRole(null); return; }
    let active = true;
    void supabase.from("chat_group_members").select("role").eq("group_id", selected.id).eq("user_id", userId).maybeSingle()
      .then(({ data, error: roleError }) => {
        if (!active) return;
        if (roleError) { console.error("LIVORA group role:", roleError); return; }
        setMyGroupRole((data?.role as "owner" | "admin" | "member" | undefined) || null);
      });
    return () => { active = false; };
  }, [selected?.id, userId]);

  async function loadGroupMembers() {
    if (!selected) return;
    const { data, error: membersError } = await supabase.from("chat_group_members")
      .select("user_id,role").eq("group_id", selected.id);
    if (membersError) { console.error("LIVORA group members:", membersError); setError(translateGroup(language, "تعذر تحميل أعضاء القروب.", "Could not load group members.")); return; }
    const ids = (data || []).map((row: any) => row.user_id);
    const { data: people, error: peopleError } = await supabase.from("profiles")
      .select("id,username,display_name,avatar_url").in("id", ids);
    if (peopleError) { console.error("LIVORA group profiles:", peopleError); return; }
    const byId = Object.fromEntries((people || []).map((person: any) => [person.id, person]));
    setGroupMembers((data || []).map((row: any) => ({ ...byId[row.user_id], id: row.user_id, role: row.role }))
      .filter((person: GroupMember) => person.username || person.display_name));
    setMyGroupRole((data || []).find((row: any) => row.user_id === userId)?.role || null);
  }

  useEffect(() => {
    if (selected) void loadGroupMembers();
    else setGroupMembers([]);
  }, [selected?.id, userId]);

  async function toggleMessageReaction(message: GroupMessage, emoji: string) {
    if (!selected) return;
    const existing = messageReactions.filter(item => item.message_id === message.id && item.user_id === userId);
    const sameReaction = existing.find(item => item.emoji === emoji);
    if (sameReaction && existing.length === 1) {
      const { error: removeError } = await supabase.from("chat_group_message_reactions").delete().eq("id", sameReaction.id);
      if (removeError) { console.error("LIVORA reaction remove:", removeError); setError(translateGroup(language, "تعذر إزالة التفاعل.", "Could not remove reaction.")); }
      else setMessageReactions(current => current.filter(item => item.id !== sameReaction.id));
      return;
    }
    if (existing.length) {
      const { error: clearError } = await supabase.from("chat_group_message_reactions").delete().eq("message_id", message.id).eq("user_id", userId);
      if (clearError) { console.error("LIVORA reaction replace:", clearError); setError(translateGroup(language, "تعذر تغيير التفاعل.", "Could not change reaction.")); return; }
      setMessageReactions(current => current.filter(item => !(item.message_id === message.id && item.user_id === userId)));
    }
    if (sameReaction) return;
    const { data, error: addError } = await supabase.from("chat_group_message_reactions")
      .insert({ message_id: message.id, user_id: userId, emoji }).select("id,message_id,user_id,emoji").single();
    if (addError) { console.error("LIVORA reaction add:", addError); setError(translateGroup(language, "تعذر إضافة التفاعل.", "Could not add reaction.")); return; }
    if (data) setMessageReactions(current => [...current.filter(item => !(item.message_id === message.id && item.user_id === userId)), data as GroupReaction]);
  }

  async function toggleMessagePin(message: GroupMessage) {
    if (!selected || busy || !["owner", "admin"].includes(myGroupRole || "")) return;
    setBusy(true); setError("");
    const { error: pinError } = await supabase.rpc("set_chat_group_message_pin", { p_message_id: message.id, p_pinned: !message.pinned_at });
    setBusy(false);
    if (pinError) { console.error("LIVORA group message pin:", pinError); setError(translateGroup(language, "تعذر تثبيت الرسالة.", "Could not update pinned message.")); return; }
    setMessages(current => current.map(item => item.id === message.id ? { ...item, pinned_at: message.pinned_at ? null : new Date().toISOString(), pinned_by: message.pinned_at ? null : userId } : item));
  }

  async function deleteGroupMessage(message: GroupMessage) {
    const canModerate = myGroupRole === "owner" || myGroupRole === "admin";
    if (!selected || busy || (message.sender_id !== userId && !canModerate)) return;
    if (!window.confirm(translateGroup(language, "هل تريد حذف هذه الرسالة من القروب؟", "Delete this group message?"))) return;
    setBusy(true); setError("");
    const { error: deleteError } = await supabase.rpc("delete_chat_group_message", { p_message_id: message.id });
    setBusy(false);
    if (deleteError) { console.error("LIVORA group message delete:", deleteError); setError(translateGroup(language, "تعذر حذف الرسالة.", "Could not delete message.")); return; }
    setMessages(current => current.filter(item => item.id !== message.id));
  }

  async function saveGroupDetails() {
    if (!selected || busy) return;
    if (groupAvatarFile && (!groupAvatarFile.type.startsWith("image/") || groupAvatarFile.size > 8 * 1024 * 1024)) {
      setError(translateGroup(language, "اختر صورة صالحة بحجم لا يتجاوز 8 ميغابايت.", "Choose a valid image up to 8 MB.")); return;
    }
    setBusy(true); setError("");
    try {
      let avatarUrl: string | null = null;
      if (groupAvatarFile) {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError || !authData.user?.id) throw new Error("AUTH_REQUIRED: " + (authError?.message || "No authenticated Supabase user"));
        const ext = groupAvatarFile.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "jpg";
        const path = authData.user.id + "/group-avatars/" + selected.id + "-" + Date.now() + "." + ext;
        const { error: uploadError } = await supabase.storage.from("livora-profile-media").upload(path, groupAvatarFile, { upsert: false, contentType: groupAvatarFile.type || "image/jpeg" });
        if (uploadError) throw new Error("STORAGE_UPLOAD: " + uploadError.message);
        avatarUrl = supabase.storage.from("livora-profile-media").getPublicUrl(path).data.publicUrl;
      }
      const { error: updateError } = await supabase.rpc("update_chat_group_details", {
        p_group_id: selected.id, p_name: editGroupName, p_avatar_url: avatarUrl
      });
      if (updateError) throw updateError;
      setSelected({ ...selected, name: editGroupName.trim(), ...(avatarUrl ? { avatar_url: avatarUrl } : {}) });
      setGroupAvatarFile(null);
      if (groupAvatarInputRef.current) groupAvatarInputRef.current.value = "";
      await loadGroups();
    } catch (updateError) {
      const detail = updateError instanceof Error ? updateError.message : String(updateError);
      console.error("LIVORA group details save failed:", detail, updateError);
      const isStorage = detail.startsWith("STORAGE_UPLOAD:");
      const isAuth = detail.startsWith("AUTH_REQUIRED:");
      setError(isArabic
        ? (isStorage ? "فشل رفع الصورة: " + detail.replace("STORAGE_UPLOAD: ", "") : isAuth ? "انتهت جلسة تسجيل الدخول. حدّث الصفحة وسجّل الدخول مجدداً." : "فشل حفظ بيانات القروب: " + detail)
        : "Could not save group details: " + detail);
    } finally { setBusy(false); }
  }

  async function manageMember(member: GroupMember, action: "remove" | "promote" | "demote") {
    if (!selected || busy) return;
    setPendingManage({ member, action });
  }

  async function confirmManageMember() {
    if (!selected || !pendingManage || busy) return;
    const { member, action } = pendingManage;
    setBusy(true); setError("");
    const { error: actionError } = await supabase.rpc("manage_chat_group_member", {
      p_group_id: selected.id, p_target_user_id: member.id, p_action: action
    });
    setBusy(false);
    if (actionError) {
      console.error("LIVORA group member action:", actionError);
      setError(translateGroup(language, "تعذر تنفيذ الإجراء. تحقق من صلاحياتك.", "Could not complete the action. Check permissions."));
      return;
    }
    setPendingManage(null);
    await loadGroupMembers();
  }

  async function deleteGroup() {
    if (!selected || busy) return;
    if (groupMembers.find(member => member.id === userId)?.role !== "owner") {
      setError(translateGroup(language, "حذف القروب متاح للمالك فقط.", "Only the group owner can delete this group."));
      return;
    }
    setPendingDeleteGroup(true);
  }

  async function confirmDeleteGroup() {
    if (!selected || !pendingDeleteGroup || busy) return;
    setBusy(true); setError("");
    const { error: deleteError } = await supabase.rpc("delete_chat_group", { p_group_id: selected.id });
    setBusy(false);
    if (deleteError) {
      console.error("LIVORA group delete:", deleteError);
      setPendingDeleteGroup(false);
      setError(translateGroup(language, "تعذر حذف القروب. تأكد أنك المالك.", "Could not delete the group. Make sure you are the owner."));
      return;
    }
    setPendingDeleteGroup(false);
    setSelected(null); setShowManagement(false); setGroupMembers([]); setMessages([]);
    await loadGroups();
  }

  async function leaveGroup() {
    if (!selected || busy) return;
    setPendingLeaveGroup(true);
  }

  async function confirmLeaveGroup() {
    if (!selected || !pendingLeaveGroup || busy) return;
    setBusy(true); setError("");
    const { error: leaveError } = await supabase.rpc("leave_chat_group", { p_group_id: selected.id });
    setBusy(false);
    if (leaveError) {
      console.error("LIVORA group leave:", leaveError);
      setPendingLeaveGroup(false);
      setError(leaveError.message?.includes("owner_cannot_leave_without_successor")
        ? (translateGroup(language, "لا يمكن للمالك مغادرة القروب قبل إضافة عضو آخر.", "The owner cannot leave until another member is added."))
        : (translateGroup(language, "تعذرت مغادرة القروب. حاول مرة ثانية.", "Could not leave the group. Please try again.")));
      return;
    }
    setPendingLeaveGroup(false);
    setSelected(null); setShowManagement(false); setGroupMembers([]);
    await loadGroups();
  }

  async function loadCreateGroupPeople() {
    setCreateGroupPeopleLoading(true);
    setCreateGroupPeople([]);
    const [followingResult, followersResult] = await Promise.all([
      supabase.from("user_follows").select("following_id").eq("follower_id", userId),
      supabase.from("user_follows").select("follower_id").eq("following_id", userId)
    ]);
    if (followingResult.error || followersResult.error) {
      console.error("LIVORA create group relationships:", followingResult.error || followersResult.error);
      setError(translateGroup(language, "تعذر تحميل قائمة الأصدقاء. حاول تحديث الصفحة.", "Could not load friends. Please refresh and try again."));
      setCreateGroupPeopleLoading(false);
      return;
    }
    const ids = [...new Set([
      ...(followingResult.data || []).map((row: any) => String(row.following_id)),
      ...(followersResult.data || []).map((row: any) => String(row.follower_id))
    ].filter((id: string) => id && id !== userId))];
    if (!ids.length) {
      setCreateGroupPeople([]);
      setCreateGroupPeopleLoading(false);
      return;
    }
    const { data: people, error: peopleError } = await supabase.from("profiles")
      .select("id,username,display_name,avatar_url").in("id", ids);
    if (peopleError) {
      console.error("LIVORA create group profiles:", peopleError);
      setError(translateGroup(language, "تعذر تحميل بيانات الأصدقاء.", "Could not load friend profiles."));
    } else {
      const byId = new Map((people || []).map((person: any) => [String(person.id), person as GroupProfile]));
      setCreateGroupPeople(ids.map(id => byId.get(id)).filter(Boolean) as GroupProfile[]);
    }
    setCreateGroupPeopleLoading(false);
  }

  useEffect(() => {
    if (!showCreate) return;
    void loadCreateGroupPeople();
  }, [showCreate, userId]);

  useEffect(() => {
    const term = createMemberSearch.trim().replace(/^@/, "").replace(/[,%()]/g, "").trim();
    if (!showCreate || term.length < 2) {
      setCreateMemberResults([]);
      setCreateMemberSearchLoading(false);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      setCreateMemberSearchLoading(true);
      const { data, error: searchError } = await supabase.from("profiles")
        .select("id,username,display_name,avatar_url")
        .neq("id", userId)
        .or("username.ilike.%"+term+"%,display_name.ilike.%"+term+"%")
        .limit(20);
      if (!active) return;
      if (searchError) {
        console.error("LIVORA create group member search:", searchError);
        setCreateMemberResults([]);
      } else {
        const friendIds = new Set(createGroupPeople.map(person => person.id));
        setCreateMemberResults((data || []).filter((person: any) => !friendIds.has(person.id)) as GroupProfile[]);
      }
      setCreateMemberSearchLoading(false);
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [createMemberSearch, showCreate, userId, createGroupPeople]);

  async function createGroup() {
    const name = groupName.trim();
    if (!name || busy) return;
    setBusy(true); setError("");
    try {
      const { data, error: createError } = await supabase.rpc("create_chat_group", { p_name: name, p_description: groupDescription.trim() }).single();
      if (createError || !data) throw createError || new Error("Group creation returned no data");
      const groupId = String((data as any).id || (data as any).group_id || "");
      if (!groupId) throw new Error("Created group ID was not returned");
      let followUpWarning = "";
      if (createGroupAvatar) {
        try {
          const { data: authData, error: authError } = await supabase.auth.getUser();
          if (authError || !authData.user?.id) throw new Error("AUTH_REQUIRED");
          const ext = createGroupAvatar.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "jpg";
          const path = authData.user.id + "/group-avatars/" + groupId + "-" + Date.now() + "." + ext;
          const { error: uploadError } = await supabase.storage.from("livora-profile-media").upload(path, createGroupAvatar, { upsert: false, contentType: createGroupAvatar.type || "image/jpeg" });
          if (uploadError) throw uploadError;
          const avatarUrl = supabase.storage.from("livora-profile-media").getPublicUrl(path).data.publicUrl;
          const { error: avatarError } = await supabase.rpc("update_chat_group_details", { p_group_id: groupId, p_name: name, p_avatar_url: avatarUrl });
          if (avatarError) throw avatarError;
        } catch (avatarError) {
          console.error("LIVORA group avatar after create:", avatarError);
          followUpWarning = translateGroup(language, "تم إنشاء القروب، لكن تعذر حفظ الصورة. يمكنك إضافتها لاحقاً من إدارة القروب.", "Group created, but the photo could not be saved. You can add it later.");
        }
      }
      if (selectedCreateMemberIds.length) {
        const { error: membersError } = await supabase.rpc("add_chat_group_members", { p_group_id: groupId, p_user_ids: selectedCreateMemberIds });
        if (membersError) { console.error("LIVORA create group add members:", membersError); followUpWarning = translateGroup(language, "تم إنشاء القروب، لكن تعذرت إضافة بعض الأعضاء. يمكنك إضافتهم من داخل القروب.", "Group created, but some members could not be added. You can add them from the group."); }
      }
      setGroupName(""); setGroupDescription(""); setCreateGroupAvatar(null); setCreateGroupAvatarPreview(""); setSelectedCreateMemberIds([]); setShowCreate(false); setError(followUpWarning);
      if (createGroupAvatarInputRef.current) createGroupAvatarInputRef.current.value = "";
      await loadGroups(); setSelected(null); setShowManagement(false); setShowMembers(false);
    } catch (createError) {
      console.error("LIVORA group create:", createError);
      const detail = createError instanceof Error ? createError.message : String(createError);
      setError(language === "ar" ? (detail.startsWith("GROUP_AVATAR_UPLOAD:") ? "تم إنشاء المجموعة، لكن تعذر رفع صورتها. يمكنك إضافتها لاحقاً من إدارة المجموعة." : detail === "AUTH_REQUIRED" ? "انتهت جلسة تسجيل الدخول. حدّث الصفحة وسجّل الدخول مجدداً." : "تعذر إنشاء المجموعة. حاول مرة أخرى.") : translateGroup(language, "تعذر إنشاء المجموعة. حاول مرة أخرى.", "Could not create group. Please try again."));
      await loadGroups();
    } finally { setBusy(false); }
  }

  async function uploadGroupAttachment(file: File, kind: "image" | "file" | "audio" | "video") {
    if (!selected || uploading) return;
    if (file.size > 25 * 1024 * 1024) { setError(translateGroup(language, "الحد الأقصى لحجم الملف 25 ميغابايت.", "Maximum file size is 25 MB.")); return; }
    setUploading(true); setError("");
    let uploadedPath: string | null = null;
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-90) || "attachment";
      const path = `${userId}/group-${selected.id}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from("livora-chat-media").upload(path, file, { upsert: false, contentType: file.type || "application/octet-stream" });
      if (uploadError) throw uploadError;
      uploadedPath = path;
      const payload = { kind, path, name: file.name || safeName, mime: file.type || "application/octet-stream", size: file.size };
      const { data, error: insertError } = await supabase.from("chat_group_messages").insert({
        group_id: selected.id, sender_id: userId, content: "LIVORA_CHAT_MEDIA::" + JSON.stringify(payload)
      }).select("id,group_id,sender_id,content,created_at").single();
      if (insertError) throw insertError;
      if (data) {
        setMessages(current => current.some(item => item.id === data.id) ? current : [...current, data as GroupMessage]);
        const { data: signed } = await supabase.storage.from("livora-chat-media").createSignedUrl(path, 3600);
        if (signed?.signedUrl) setMediaUrls(current => ({ ...current, [data.id]: signed.signedUrl }));
      }
      setAttachment(null);
      await supabase.from("chat_groups").update({ updated_at: new Date().toISOString() }).eq("id", selected.id);
    } catch (uploadError) {
      console.error("LIVORA group attachment failed:", uploadError);
      if (uploadedPath) await supabase.storage.from("livora-chat-media").remove([uploadedPath]);
      setError(translateGroup(language, "تعذر إرسال المرفق. حاول مرة ثانية.", "Could not send attachment. Please try again."));
    } finally { setUploading(false); }
  }

  async function toggleGroupRecording() {
    if (!selected || uploading) return;
    if (recording && recorderRef.current) { recorderRef.current.stop(); setRecording(false); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(translateGroup(language, "تسجيل الصوت غير مدعوم في هذا المتصفح.", "Audio recording is not supported in this browser.")); return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder; recordingChunksRef.current = [];
      recorder.ondataavailable = event => { if (event.data.size) recordingChunksRef.current.push(event.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        const blob = new Blob(recordingChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size) void uploadGroupAttachment(new File([blob], `livora-group-voice-${Date.now()}.webm`, { type: blob.type }), "audio");
      };
      recorder.start(); setRecording(true);
    } catch (recordError) {
      console.error("LIVORA group microphone permission:", recordError);
      setError(translateGroup(language, "اسمح باستخدام الميكروفون لتسجيل رسالة صوتية.", "Allow microphone access to record a voice message."));
    }
  }

  async function sendMessage(event: React.FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!selected || !content || busy) return;
    setBusy(true);
    const { data, error: sendError } = await supabase.from("chat_group_messages")
      .insert({ group_id: selected.id, sender_id: userId, content }).select("id,group_id,sender_id,content,created_at").single();
    setBusy(false);
    if (sendError) { console.error("LIVORA group send:", sendError); setError(translateGroup(language, "تعذر إرسال الرسالة.", "Could not send message.")); return; }
    if (data) setMessages(current => current.some(item => item.id === data.id) ? current : [...current, data as GroupMessage]);
    setDraft("");
    await supabase.from("chat_groups").update({ updated_at: new Date().toISOString() }).eq("id", selected.id);
  }

  async function loadMyFollowers() {
    if (!selected) return;
    setFollowersLoading(true);
    const { data: relations, error: relationError } = await supabase.from("user_follows")
      .select("follower_id").eq("following_id", userId);
    if (relationError) {
      console.error("LIVORA group followers:", relationError);
      setError(translateGroup(language, "تعذر تحميل متابعيك.", "Could not load your followers."));
      setFollowersLoading(false);
      return;
    }
    const ids = [...new Set((relations || []).map((row: any) => String(row.follower_id)).filter(Boolean))];
    const existingIds = new Set(groupMembers.map(member => member.id));
    const availableIds = ids.filter(id => id !== userId && !existingIds.has(id));
    if (!availableIds.length) { setFollowerProfiles([]); setFollowersLoading(false); return; }
    const { data: people, error: peopleError } = await supabase.from("profiles")
      .select("id,username,display_name,avatar_url").in("id", availableIds);
    if (peopleError) {
      console.error("LIVORA follower profiles:", peopleError);
      setError(translateGroup(language, "تعذر تحميل بيانات المتابعين.", "Could not load follower profiles."));
      setFollowerProfiles([]);
    } else {
      const byId = new Map((people || []).map((person: any) => [person.id, person as GroupProfile]));
      setFollowerProfiles(availableIds.map(id => byId.get(id)).filter(Boolean) as GroupProfile[]);
    }
    setFollowersLoading(false);
  }

  async function searchMembers(value: string) {
    setMemberSearch(value);
    const term = value.trim().replace(/^@/, "");
    if (term.length < 2) { setMemberResults([]); return; }
    const { data, error: searchError } = await supabase.from("profiles")
      .select("id,username,display_name,avatar_url").neq("id", userId)
      .ilike("username", "%" + term + "%").limit(12);
    if (searchError) { console.error("LIVORA group member search:", searchError); return; }
    setMemberResults((data || []) as GroupProfile[]);
  }

  async function addMember(profile: GroupProfile) {
    if (!selected || busy) return;
    setBusy(true); setError("");
    const { data, error: conflictError } = await supabase.rpc("get_chat_group_block_conflicts", {
      p_group_id: selected.id, p_user_id: profile.id
    });
    setBusy(false);
    if (conflictError) {
      console.error("LIVORA group block warning:", conflictError);
      setError(translateGroup(language, "تعذر التحقق من حالة الحظر. حاول مرة ثانية.", "Could not check block status. Please try again."));
      return;
    }
    const conflicts = (data || []) as GroupProfile[];
    if (conflicts.length) {
      setPendingAdd(profile);
      setBlockConflicts(conflicts);
      return;
    }
    await confirmAddMember(profile);
  }

  async function confirmAddMember(profile: GroupProfile) {
    if (!selected || busy) return;
    setBusy(true); setError("");
    const { error: addError } = await supabase.rpc("add_chat_group_members", { p_group_id: selected.id, p_user_ids: [profile.id] });
    setBusy(false);
    if (addError) { console.error("LIVORA group add member:", addError); setError(translateGroup(language, "تعذرت إضافة العضو. تأكد من صلاحياتك.", "Could not add member. Check your group permissions.")); return; }
    setPendingAdd(null); setBlockConflicts([]);
    setMemberResults(current => current.filter(person => person.id !== profile.id));
    setFollowerProfiles(current => current.filter(person => person.id !== profile.id));
    setMemberSearch("");
    setShowMembers(false);
  }

  return <section className="chat-groups-root" onPointerDownCapture={event => { if (openMessageActions && !(event.target as HTMLElement).closest("[data-message-actions]")) setOpenMessageActions(null); }} style={selected ? fullScreenShell : groupListShell} dir={language === "ar" ? "rtl" : "ltr"}>
    {selected ? <>
      <div style={groupHeader}>
        <button type="button" onClick={() => { setSelected(null); setShowMembers(false); setShowManagement(false); setShowGroupActions(false); }} aria-label={translateGroup(language, "رجوع للقروبات", "Back to groups")} style={chatHeaderBack}><ArrowRight size={19}/></button>
        <span style={chatHeaderAvatar}>{selected.avatar_url ? <img src={selected.avatar_url} alt="" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}/> : <Users size={23}/>}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ display: "block", fontSize: 16, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{selected.name}</strong>
          <small style={{ opacity: .65 }}>{translateGroup(language, "محادثة جماعية", "Group conversation")}</small>
        </span>
        <button type="button" onClick={() => setShowGroupActions(value => !value)} style={chatHeaderMore} title={translateGroup(language, "خيارات القروب", "Group options")}><MoreVertical size={20}/></button>
      </div>
      {showGroupActions && <div style={groupActionsPanel}>
        <button type="button" onClick={() => { setShowMembers(true); setShowManagement(false); setShowGroupActions(false); setMemberSearch(""); setMemberResults([]); setFollowerProfiles([]); setError(""); void (async () => { await loadGroupMembers(); await loadMyFollowers(); })(); }} style={groupActionButton} dir={translateGroup(language, "rtl", "ltr")}><UserPlus size={21} style={groupActionIcon}/><span>{translateGroup(language, "إضافة أعضاء", "Add members")}</span></button>
        <button type="button" onClick={() => { setShowManagement(true); setShowMembers(false); setShowGroupActions(false); setEditGroupName(selected.name); setGroupAvatarFile(null); if (groupAvatarInputRef.current) groupAvatarInputRef.current.value = ""; void loadGroupMembers(); }} style={groupActionButton} dir={translateGroup(language, "rtl", "ltr")}><Settings size={21} style={groupActionIcon}/><span>{translateGroup(language, "إدارة القروب", "Manage group")}</span></button>
      </div>}
      {showManagement && <div style={managementOverlay}>
        <div style={managementScreenHeader}>
          <button type="button" onClick={() => setShowManagement(false)} style={chatHeaderBack} aria-label={translateGroup(language, "رجوع للمحادثة", "Back to chat")}><ArrowRight size={20}/></button>
          <strong style={{ fontSize: 19, flex: 1 }}>{translateGroup(language, "إدارة القروب", "Group management")}</strong>
          <button type="button" onClick={() => setShowManagement(false)} style={chatHeaderMore} aria-label={translateGroup(language, "إغلاق", "Close")}><X size={19}/></button>
        </div>
        <div style={managementScreenContent}>
        <div style={managementPanel}>
        <label style={managementLabel}>{translateGroup(language, "اسم القروب", "Group name")}</label>
        <input value={editGroupName} onChange={event => setEditGroupName(event.target.value)} maxLength={80} style={fieldStyle}/>
        <label style={managementLabel}>{translateGroup(language, "صورة القروب", "Group photo")}</label>
        <input ref={groupAvatarInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif" hidden onChange={event => { const file = event.target.files?.[0] || null; setGroupAvatarFile(file); if (file && (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024)) setError(translateGroup(language, "الصورة غير مدعومة أو أكبر من 8 ميغابايت.", "Unsupported image or larger than 8 MB.")); else setError(""); }}/>
        <div style={avatarPickerRow}>
          <button type="button" onClick={() => groupAvatarInputRef.current?.click()} disabled={busy} style={avatarPickerButton}><Paperclip size={18}/>{translateGroup(language, "اختيار صورة من المعرض", "Choose photo from gallery")}</button>
          <span style={avatarFileName}>{groupAvatarFile?.name || (translateGroup(language, "لم يتم اختيار صورة", "No image selected"))}</span>
        </div>
        <button type="button" disabled={busy || !editGroupName.trim()} onClick={() => void saveGroupDetails()} style={groupSaveButton}><Save size={18}/><span>{translateGroup(language, "حفظ التعديلات", "Save changes")}</span></button>
        <div style={{ borderTop: "1px solid rgba(255,255,255,.1)", paddingTop: 10, marginTop: 4 }}>
          <strong>{translateGroup(language, "أعضاء القروب", "Group members")} ({groupMembers.length})</strong>
          {groupMembers.map(member => <div key={member.id} style={memberRow}>
            {member.avatar_url ? <img src={member.avatar_url} alt="" style={memberAvatar}/> : <span style={memberAvatar}><Users size={16}/></span>}
            <span style={{ minWidth: 0, flex: 1 }}>
              <strong style={{ display: "block" }}>{member.display_name || member.username || "User"}</strong>
              <small style={{ opacity: .65 }}>@{member.username || "—"} · {member.role === "owner" ? (translateGroup(language, "المالك", "Owner")) : member.role === "admin" ? (translateGroup(language, "مشرف", "Admin")) : (translateGroup(language, "عضو", "Member"))}</small>
            </span>
            {member.role !== "owner" && <span style={{ display: "flex", gap: 5 }}>
              {groupMembers.find(item => item.id === userId)?.role === "owner" && <button type="button" disabled={busy} onClick={() => void manageMember(member, member.role === "admin" ? "demote" : "promote")} style={miniAction} title={member.role === "admin" ? (translateGroup(language, "إزالة الإشراف", "Demote")) : (translateGroup(language, "ترقية لمشرف", "Promote"))}><Crown size={15}/></button>}
              {(groupMembers.find(item => item.id === userId)?.role === "owner" || (groupMembers.find(item => item.id === userId)?.role === "admin" && member.role === "member")) && <button type="button" disabled={busy} onClick={() => void manageMember(member, "remove")} style={miniAction} title={translateGroup(language, "إزالة العضو", "Remove member")}><Trash2 size={15}/></button>}
            </span>}
          </div>)}
        </div>
        <div style={managementActions}>
          {groupMembers.find(member => member.id === userId)?.role === "owner" && <button type="button" disabled={busy} onClick={() => void deleteGroup()} style={deleteGroupButton}>{translateGroup(language, "حذف القروب نهائياً", "Delete group permanently")}</button>}
          <button type="button" disabled={busy} onClick={() => void leaveGroup()} style={leaveButton}>{translateGroup(language, "مغادرة القروب", "Leave group")}</button>
        </div>
        </div>
        </div>
      </div>}
      {showMembers && <div style={managementOverlay}>
        <div style={managementScreenHeader}>
          <button type="button" onClick={() => { setShowMembers(false); setMemberSearch(""); setMemberResults([]); setError(""); }} style={chatHeaderBack} aria-label={translateGroup(language, "رجوع للمحادثة", "Back to chat")}><ArrowRight size={20}/></button>
          <strong style={{ fontSize: 19, flex: 1 }}>{translateGroup(language, "إضافة أعضاء", "Add members")}</strong>
          <button type="button" onClick={() => { setShowMembers(false); setMemberSearch(""); setMemberResults([]); setError(""); }} style={chatHeaderMore} aria-label={translateGroup(language, "إغلاق", "Close")}><X size={19}/></button>
        </div>
        <div style={managementScreenContent}>
          <div style={managementPanel}>
            <div style={{ marginBottom: 20, padding: "14px 15px", borderRadius: 16, background: "linear-gradient(145deg, rgba(18,72,47,.34), rgba(7,28,19,.52))", border: "1px solid rgba(112,220,164,.16)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <span style={{ width: 38, height: 38, borderRadius: 12, display: "grid", placeItems: "center", color: "#8de8ba", background: "rgba(49,190,119,.13)" }}><Users size={20}/></span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: "block", color: "#c5f7dc", fontSize: 16 }}>{translateGroup(language, "إضافة أصدقاء", "Add friends")}</strong>
                  <small style={{ display: "block", opacity: .62, marginTop: 3 }}>{translateGroup(language, "اختر من يتابعك لإضافته مباشرة إلى المجموعة", "Choose followers to add directly to this group")}</small>
                </div>
                <span style={{ fontSize: 12, color: "#9be8bd", background: "rgba(49,190,119,.12)", borderRadius: 20, padding: "5px 9px" }}>{followerProfiles.length}</span>
              </div>
              {followersLoading ? <div style={{ padding: "26px 8px", textAlign: "center", opacity: .72 }}>{translateGroup(language, "جارٍ تحميل أصدقائك...", "Loading friends...")}</div> : followerProfiles.length === 0 ? <div style={{ marginTop: 12, padding: "22px 14px", borderRadius: 14, textAlign: "center", background: "rgba(2,18,11,.42)", border: "1px dashed rgba(130,210,166,.2)" }}>
                <span style={{ margin: "0 auto 10px", width: 48, height: 48, borderRadius: 16, display: "grid", placeItems: "center", color: "#83dcae", background: "rgba(49,190,119,.12)" }}><UserPlus size={23}/></span>
                <strong style={{ display: "block", fontSize: 14, color: "#d5e9dd" }}>{translateGroup(language, "لا يوجد أصدقاء متاحون حالياً", "No friends available yet")}</strong>
                <p style={{ margin: "6px 0 0", fontSize: 12, lineHeight: 1.7, opacity: .62 }}>{translateGroup(language, "عندما يتابعك أشخاص، ستظهر حساباتهم هنا لتضيفهم بسهولة.", "People who follow you will appear here so you can add them easily.")}</p>
              </div> : followerProfiles.map(person => <button key={person.id} type="button" disabled={busy} onClick={() => void addMember(person)} style={{ ...personButton, marginTop: 9, minHeight: 62, color: "#e8f5ec", borderColor: "rgba(116,220,165,.16)", background: "rgba(4,27,17,.58)", borderRadius: 14 }}>
                {person.avatar_url ? <img src={person.avatar_url} alt="" style={{ ...conflictAvatar, width: 42, height: 42, borderRadius: 14 }}/> : <span style={{ ...conflictAvatar, width: 42, height: 42, borderRadius: 14 }}><Users size={17}/></span>}
                <span style={{ minWidth: 0, flex: 1, textAlign: "start" }}><strong style={{ display: "block", fontSize: 14 }}>{person.display_name || person.username || (translateGroup(language, "مستخدم", "User"))}</strong><small style={{ opacity: .62 }}>@{person.username || "—"}</small></span>
                <span style={{ width: 30, height: 30, display: "grid", placeItems: "center", borderRadius: 10, color: "#8ce8b7", background: "rgba(49,190,119,.13)" }}><Plus size={17}/></span>
              </button>)}
            </div>
            <div style={{ paddingTop: 17, borderTop: "1px solid rgba(116,220,165,.14)" }}>
              <strong style={{ display: "block", marginBottom: 5, fontSize: 15 }}>{translateGroup(language, "البحث باسم المستخدم", "Search by username")}</strong>
              <p style={{ margin: "0 0 12px", fontSize: 12, opacity: .6 }}>{translateGroup(language, "يمكنك العثور على أي مستخدم باستخدام اسمه.", "Find any user by their username.")}</p>
              <div style={{ position: "relative" }}>
                <input autoFocus value={memberSearch} onChange={event => void searchMembers(event.target.value)} placeholder={translateGroup(language, "ابحث باسم المستخدم...", "Search by username...")} style={{ ...fieldStyle, paddingInlineEnd: 42 }}/>
                <span style={{ position: "absolute", insetInlineEnd: 14, top: "50%", transform: "translateY(-50%)", color: "#8bdcb0", pointerEvents: "none" }}><Users size={18}/></span>
              </div>
            {memberSearch.trim().length > 0 && memberSearch.trim().replace(/^@/, "").length < 2 && <p style={{ opacity: .65, fontSize: 13 }}>{translateGroup(language, "اكتب حرفين على الأقل للبحث.", "Enter at least 2 characters to search.")}</p>}
            {memberResults.map(person => <button key={person.id} type="button" disabled={busy} onClick={() => void addMember(person)} style={{ ...personButton, marginTop: 8, color: "#e8f5ec", borderColor: "rgba(116,220,165,.16)", background: "rgba(20,65,42,.22)" }}>
              {person.avatar_url ? <img src={person.avatar_url} alt="" style={conflictAvatar}/> : <span style={conflictAvatar}><Users size={17}/></span>}
              <span style={{ minWidth: 0, flex: 1, textAlign: "start" }}><strong style={{ display: "block" }}>{person.display_name || person.username || (translateGroup(language, "مستخدم", "User"))}</strong><small style={{ opacity: .7 }}>@{person.username || "—"}</small></span>
              <Plus size={18}/>
            </button>)}
            {memberSearch.trim().replace(/^@/, "").length >= 2 && memberResults.length === 0 && <p style={{ opacity: .65, textAlign: "center", padding: 18 }}>{translateGroup(language, "لا توجد نتائج حالياً.", "No results found.")}</p>}
            </div>
            {busy && <p style={{ color: "#86efac", textAlign: "center" }}>{translateGroup(language, "جارٍ تنفيذ الطلب...", "Working...")}</p>}
            {error && <p role="alert" style={{ color: "#f87171", fontSize: 13 }}>{error}</p>}
          </div>
        </div>
      </div>}
      {messages.some(message => message.pinned_at) && <div style={{ margin: "8px 14px", padding: "10px 13px", borderRadius: 13, border: "1px solid rgba(110,220,160,.22)", background: "rgba(30,100,62,.18)", color: "#b8f3ce", fontSize: 12 }}>
        <strong style={{ display: "block", marginBottom: 4 }}>📌 {translateGroup(language, "رسالة مثبتة", "Pinned message")}</strong>
        <span>{messages.filter(message => message.pinned_at).slice(-1)[0]?.content.startsWith("LIVORA_CHAT_MEDIA::") ? (translateGroup(language, "مرفق مثبت", "Pinned attachment")) : messages.filter(message => message.pinned_at).slice(-1)[0]?.content}</span>
      </div>}
      <div style={messagesPanel}>
        {messages.length === 0 ? <p style={{ opacity: .65, textAlign: "center" }}>{translateGroup(language, "ابدأ أول محادثة في القروب 💚", "Start the group conversation 💚")}</p> : messages.map(message => {
          const isMedia = message.content.startsWith("LIVORA_CHAT_MEDIA::");
          let media: { kind: string; path: string; name: string; mime: string; size: number } | null = null;
          if (isMedia) { try { media = JSON.parse(message.content.slice("LIVORA_CHAT_MEDIA::".length)); } catch { media = null; } }
          const url = mediaUrls[message.id];
          return <div key={message.id} onTouchStart={() => { if (messageLongPressTimer.current) clearTimeout(messageLongPressTimer.current); messageLongPressTimer.current = setTimeout(() => setOpenMessageActions(message.id), 520); }} onTouchEnd={() => { if (messageLongPressTimer.current) { clearTimeout(messageLongPressTimer.current); messageLongPressTimer.current = null; } }} onTouchMove={() => { if (messageLongPressTimer.current) { clearTimeout(messageLongPressTimer.current); messageLongPressTimer.current = null; } }} onContextMenu={event => { event.preventDefault(); setOpenMessageActions(message.id); }} style={{ position: "relative", alignSelf: message.sender_id === userId ? "flex-end" : "flex-start", maxWidth: "86%", minWidth: 100, padding: 10, borderRadius: 14, background: message.sender_id === userId ? "rgba(34,197,94,.18)" : "rgba(255,255,255,.07)", WebkitTouchCallout: "none", userSelect: "none" }}>
            {message.sender_id !== userId && <small style={{ display: "block", color: "#4ade80", marginBottom: 5 }}>{profiles[message.sender_id]?.display_name || profiles[message.sender_id]?.username || (translateGroup(language, "عضو", "Member"))}</small>}
            {media ? <div style={{ display: "grid", gap: 7 }}>
              {media.kind === "image" && url ? <img src={url} alt={media.name} style={{ maxWidth: "100%", maxHeight: 300, borderRadius: 10, objectFit: "contain" }}/> : null}
              {media.kind === "video" && url ? <video src={url} controls playsInline preload="metadata" style={{ maxWidth: "100%", maxHeight: 300, borderRadius: 10 }}/> : null}
              {media.kind === "audio" && url ? <audio src={url} controls style={{ width: "min(260px, 65vw)" }}/> : null}
              {media.kind === "file" && url ? <a href={url} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", gap: 8, color: "#bbf7d0", textDecoration: "none" }}><FileText size={18}/><span>{media.name}</span><Download size={16}/></a> : null}
              {!url && <small>{translateGroup(language, "جارٍ تحميل المرفق...", "Loading attachment...")}</small>}
            </div> : <span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{message.content}</span>}
            <small style={{ display: "block", opacity: .55, fontSize: 10, marginTop: 5, textAlign: "end" }}>{new Date(message.created_at).toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" })}</small>
            <div data-reaction-bar="true" style={{ display: "grid", gridTemplateColumns: "repeat(6, 36px)", alignItems: "center", justifyContent: "start", gap: 6, marginTop: 8, paddingTop: 7, borderTop: "1px solid rgba(190,230,202,.08)", width: "max-content", maxWidth: "100%" }}>
              {reactionEmojis.map(emoji => {
                const matching = messageReactions.filter(item => item.message_id === message.id && item.emoji === emoji);
                const selectedByMe = matching.some(item => item.user_id === userId);
                return <button key={emoji} type="button" aria-label={(translateGroup(language, "تفاعل ", "React ")) + emoji} aria-pressed={selectedByMe} onClick={() => void toggleMessageReaction(message, emoji)} style={{ appearance: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", position: "relative", width: 36, minWidth: 36, maxWidth: 36, height: 36, minHeight: 36, maxHeight: 36, aspectRatio: "1 / 1", flex: "0 0 36px", padding: 0, margin: 0, borderRadius: 8, overflow: "visible", boxSizing: "border-box", border: selectedByMe ? "1px solid rgba(74,222,128,.8)" : "1px solid rgba(190,230,202,.14)", background: selectedByMe ? "rgba(34,197,94,.28)" : "rgba(3,18,10,.38)", color: "#e8f5ec", fontSize: 16, lineHeight: 1, cursor: "pointer" }}>{emoji}{matching.length > 0 && <small style={{ position: "absolute", bottom: -5, insetInlineEnd: -4, minWidth: 12, height: 12, padding: "0 2px", borderRadius: 7, background: "#14532d", color: "#dcfce7", fontSize: 8, lineHeight: "12px", fontWeight: 700 }}>{matching.length}</small>}</button>;
              })}
              <button type="button" aria-label={translateGroup(language, "إيموجيات إضافية", "More reactions")} aria-expanded={expandedReactionPicker === message.id} onClick={() => setExpandedReactionPicker(current => current === message.id ? null : message.id)} style={{ appearance: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", width: 36, minWidth: 36, maxWidth: 36, height: 36, minHeight: 36, maxHeight: 36, aspectRatio: "1 / 1", flex: "0 0 36px", padding: 0, margin: 0, borderRadius: 8, boxSizing: "border-box", border: "1px solid rgba(134,239,172,.28)", background: "rgba(20,65,42,.7)", color: "#a7e9bf", fontSize: 20, lineHeight: 1, cursor: "pointer" }}>+</button>
            </div>
            {expandedReactionPicker === message.id && <div data-extra-reactions="true" style={{ display: "grid", gridTemplateColumns: "repeat(6, 30px)", gap: 6, width: "max-content", maxWidth: "100%", marginTop: 7, padding: 8, borderRadius: 12, border: "1px solid rgba(134,239,172,.18)", background: "rgba(3,18,10,.96)", boxShadow: "0 8px 20px rgba(0,0,0,.28)" }}>
              {extraReactionEmojis.map(emoji => <button key={emoji} type="button" aria-label={(translateGroup(language, "تفاعل ", "React ")) + emoji} onClick={() => { setExpandedReactionPicker(null); void toggleMessageReaction(message, emoji); }} style={{ appearance: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", width: 30, height: 30, minWidth: 30, padding: 0, borderRadius: 8, border: "1px solid rgba(190,230,202,.12)", background: "rgba(20,50,35,.72)", color: "#e8f5ec", fontSize: 16, lineHeight: 1, cursor: "pointer" }}>{emoji}</button>)}
            </div>}
            {message.pinned_at && <small style={{ display: "block", color: "#86efac", marginTop: 5 }}>📌 {translateGroup(language, "مثبتة", "Pinned")}</small>}
            {(() => {
              const canPin = myGroupRole === "owner" || myGroupRole === "admin";
              const senderRole = groupMembers.find(member => member.id === message.sender_id)?.role;
              const canDelete = message.sender_id === userId || myGroupRole === "owner" || (myGroupRole === "admin" && senderRole === "member");
              const sender = groupMembers.find(member => member.id === message.sender_id);
              const canRemoveSender = message.sender_id !== userId && !!sender && (myGroupRole === "owner" ? sender.role !== "owner" : myGroupRole === "admin" && sender.role === "member");
              if (!canPin && !canDelete && !canRemoveSender) return null;
              return openMessageActions === message.id ? <div data-message-actions="true" style={{ position: "absolute", zIndex: 20, top: "calc(100% + 7px)", insetInlineStart: 0, width: "min(160px, calc(100vw - 32px))", minWidth: 0, maxWidth: "calc(100vw - 32px)", boxSizing: "border-box", padding: 6, display: "grid", gap: 4, border: "1px solid rgba(134,239,172,.22)", borderRadius: 14, background: "rgba(10,35,23,.98)", boxShadow: "0 12px 30px rgba(0,0,0,.42)", backdropFilter: "blur(12px)" }}>
                {canPin && <button type="button" disabled={busy} onClick={() => { setOpenMessageActions(null); void toggleMessagePin(message); }} style={{ appearance: "none", display: "flex", alignItems: "center", gap: 10, width: "100%", border: 0, borderRadius: 9, padding: "9px 10px", minHeight: 46, background: "rgba(30,100,62,.22)", color: "#a7e9bf", textAlign: "start", fontSize: 13, fontWeight: 600, cursor: "pointer" }}><Pin size={16}/>{message.pinned_at ? (translateGroup(language, "إلغاء التثبيت", "Unpin")) : (translateGroup(language, "تثبيت", "Pin"))}</button>}
                {canDelete && <button type="button" disabled={busy} onClick={() => { setOpenMessageActions(null); void deleteGroupMessage(message); }} style={{ appearance: "none", display: "flex", alignItems: "center", gap: 10, width: "100%", border: "1px solid rgba(248,113,113,.16)", borderRadius: 9, padding: "11px 12px", background: "rgba(100,25,30,.22)", color: "#fca5a5", textAlign: "start", fontSize: 13, fontWeight: 600, cursor: "pointer" }}><Trash2 size={16}/>{translateGroup(language, "حذف", "Delete")}</button>}
                {canRemoveSender && sender && <button type="button" disabled={busy} onClick={() => { setOpenMessageActions(null); void manageMember(sender, "remove"); }} style={{ appearance: "none", display: "flex", alignItems: "center", gap: 10, width: "100%", border: "1px solid rgba(248,113,113,.22)", borderRadius: 9, padding: "11px 12px", background: "linear-gradient(135deg,rgba(127,29,29,.3),rgba(69,10,10,.2))", color: "#fca5a5", textAlign: "start", fontSize: 13, fontWeight: 650, cursor: "pointer" }}><UserMinus size={16}/>{translateGroup(language, "إخراج العضو", "Remove member")}</button>}
              </div> : null;
            })()}
          </div>;
        })}
      </div>
      <form onSubmit={sendMessage} style={composerStyle}>
        <input ref={fileInputRef} type="file" accept="image/*,audio/*,video/mp4,video/webm,application/pdf,text/plain" hidden onChange={event => { const file = event.target.files?.[0]; if (file) setAttachment(file); event.currentTarget.value = ""; }}/>
        {attachment && <div style={attachmentPreview}><span>{attachment.name}</span><button type="button" onClick={() => setAttachment(null)} style={iconButton}><X size={15}/></button></div>}
        <div style={composerTools}>
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading || busy} style={iconButton} title={translateGroup(language, "إرفاق صورة أو ملف", "Attach image or file")}><Paperclip size={18}/></button>
          <button type="button" onClick={() => void toggleGroupRecording()} disabled={uploading || busy} style={{ ...iconButton, color: recording ? "#f87171" : "inherit" }} title={recording ? (translateGroup(language, "إيقاف التسجيل", "Stop recording")) : (translateGroup(language, "تسجيل صوتي", "Voice message"))}><Mic size={18}/></button>
          <MentionComposer as="input" value={draft} onChange={setDraft} placeholder={recording ? (translateGroup(language, "جارٍ تسجيل الصوت...", "Recording audio...")) : (translateGroup(language, "اكتب رسالة للقروب...", "Message the group..."))} className="chat-group-mention-input" disabled={recording || uploading}/>
          {attachment ? <button type="button" disabled={uploading || busy} onClick={() => void uploadGroupAttachment(attachment, attachment.type.startsWith("image/") ? "image" : attachment.type.startsWith("audio/") ? "audio" : attachment.type.startsWith("video/") ? "video" : "file")} style={sendButton}>{uploading ? "…" : <Send size={18}/>}</button> : <button type="submit" disabled={!draft.trim() || busy || uploading} style={sendButton}><Send size={18}/></button>}
        </div>
      </form>
    </> : <>
      {createButtonTargetId && typeof document !== "undefined" && document.getElementById(createButtonTargetId) ? createPortal(
        <div className="chat-groups-toolbar" style={{ ...groupToolbar, justifyContent: "flex-start", margin: 0 }}>
         <button className="chat-groups-create" type="button" onClick={() => { setError(""); setCreateGroupPeople([]); setSelectedCreateMemberIds([]); setCreateMemberSearch(""); setShowCreate(true); }} style={createButton}><Plus size={15}/>{translateGroup(language, "إنشاء قروب", "New group")}</button>
        </div>,
        document.getElementById(createButtonTargetId)!
      ) : <div className="chat-groups-toolbar" style={groupToolbar}>
         <button className="chat-groups-create" type="button" onClick={() => { setError(""); setCreateGroupPeople([]); setSelectedCreateMemberIds([]); setCreateMemberSearch(""); setShowCreate(value => !value); }} style={createButton}><Plus size={15}/>{translateGroup(language, "إنشاء قروب", "New group")}</button>
      </div>}
      {showCreate && <div role="dialog" aria-modal="true" aria-labelledby="create-group-title" style={createGroupOverlay}>
        <div style={createGroupScreen}>
          <header style={createGroupHeader}>
            <button type="button" aria-label={translateGroup(language, "رجوع", "Back")} onClick={() => { if (!busy) { setShowCreate(false); setGroupName(""); } }} style={chatHeaderBack}><ArrowRight size={22}/></button>
            <strong id="create-group-title" style={{ flex: 1, textAlign: "center", fontSize: 18 }}>{translateGroup(language, "إنشاء قروب جديد", "Create a new group")}</strong>
            <span style={{ width: 44, flex: "0 0 44px" }} />
          </header>
          {showMemberSearchPage && <div role="dialog" aria-modal="true" aria-labelledby="group-member-search-title" style={{ ...managementOverlay, zIndex: 10130 }}>
            <div style={managementScreenHeader}>
              <button type="button" onClick={() => setShowMemberSearchPage(false)} style={chatHeaderBack} aria-label={translateGroup(language, "رجوع", "Back")}><ArrowRight size={20}/></button>
              <strong id="group-member-search-title" style={{ flex: 1, fontSize: 18 }}>{translateGroup(language, "البحث عن الأعضاء", "Search members")}</strong>
              <button type="button" onClick={() => { setShowMemberSearchPage(false); setCreateMemberSearch(""); setCreateMemberResults([]); }} style={chatHeaderMore} aria-label={translateGroup(language, "إغلاق", "Close")}><X size={19}/></button>
            </div>
            <div style={managementScreenContent}><div style={managementPanel}>
              <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "0 12px", minHeight: 50, borderRadius: 14, border: "1px solid rgba(116,220,165,.22)", background: "rgba(2,15,8,.5)" }}>
                <Search size={19} color="#8ebda0"/><input autoFocus value={createMemberSearch} onChange={event => setCreateMemberSearch(event.target.value)} placeholder={translateGroup(language, "ابحث بالاسم أو اسم المستخدم...", "Search by name or username...")} style={{ flex: 1, minWidth: 0, border: 0, outline: "none", background: "transparent", color: "#e8f5ec", fontSize: 14 }}/>
                {createMemberSearch && <button type="button" onClick={() => { setCreateMemberSearch(""); setCreateMemberResults([]); }} style={{ border: 0, background: "transparent", color: "#9db9a8", padding: 4 }}><X size={17}/></button>}
              </div>
              <p style={{ margin: "0 0 3px", color: "#91b5a0", fontSize: 12 }}>{translateGroup(language, "اختر أصدقاءك من القائمة، أو ابحث عن أي حساب آخر في LIVORA.", "Choose friends below, or search for any other LIVORA account.")}</p>
              <section style={{ display: "grid", gap: 9, marginTop: 8 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <strong style={{ color: "#a8f0c5", fontSize: 14 }}>{translateGroup(language, "أصدقاؤك", "Your friends")}</strong>
                  <span style={{ color: "#91b5a0", fontSize: 11 }}>{createGroupPeople.length} {translateGroup(language, "حساب", "accounts")}</span>
                </div>
                {createGroupPeopleLoading ? <p style={{ color: "#9db9a8", fontSize: 13 }}>{translateGroup(language, "جارٍ تحميل الأصدقاء...", "Loading friends...")}</p> : createGroupPeople.length ? <div style={{ display: "grid", gap: 7, maxHeight: 330, overflowY: "auto", overscrollBehavior: "contain" }}>
                  {createGroupPeople.map(person => {
                    const chosen = selectedCreateMemberIds.includes(person.id);
                    return <button key={person.id} type="button" onClick={() => setSelectedCreateMemberIds(current => chosen ? current.filter(id => id !== person.id) : [...current, person.id])} style={{ width: "100%", minWidth: 0, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 11, padding: 11, borderRadius: 14, border: "1px solid " + (chosen ? "rgba(116,220,165,.58)" : "rgba(116,220,165,.12)"), background: chosen ? "rgba(22,163,74,.16)" : "rgba(2,15,8,.32)", color: "#e8f5ec", textAlign: "start" }}>
                      {person.avatar_url ? <img src={person.avatar_url} alt="" style={{ width: 44, height: 44, flex: "0 0 44px", borderRadius: "50%", objectFit: "cover" }}/> : <span style={{ width: 44, height: 44, flex: "0 0 44px", borderRadius: "50%", display: "grid", placeItems: "center", background: "rgba(34,197,94,.14)" }}><Users size={18}/></span>}
                      <span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: "block", fontSize: 14 }}>{person.display_name || person.username || (translateGroup(language, "مستخدم", "User"))}</strong><small style={{ opacity: .65 }}>@{person.username || "—"}</small></span>
                      <span style={{ width: 27, height: 27, borderRadius: 8, display: "grid", placeItems: "center", background: chosen ? "#16a34a" : "rgba(255,255,255,.06)", color: "#fff" }}>{chosen ? "✓" : <Plus size={15}/>}</span>
                    </button>;
                  })}
                </div> : <p style={{ color: "#f0c98a", fontSize: 13 }}>{translateGroup(language, "لم يتم العثور على أصدقاء في قائمة المتابعة حالياً.", "No friends were found in your follow list.")}</p>}
              </section>
              {createMemberSearch.trim().length >= 2 && <section style={{ display: "grid", gap: 8, marginTop: 16 }}>
                <strong style={{ color: "#a8f0c5", fontSize: 14 }}>{translateGroup(language, "نتائج البحث", "Search results")}</strong>
                {createMemberSearchLoading ? <p style={{ color: "#9db9a8", fontSize: 13 }}>{translateGroup(language, "جارٍ البحث...", "Searching...")}</p> : createMemberResults.length ? createMemberResults.map(person => {
                  const chosen = selectedCreateMemberIds.includes(person.id);
                  return <button key={person.id} type="button" onClick={() => setSelectedCreateMemberIds(current => chosen ? current.filter(id => id !== person.id) : [...current, person.id])} style={{ width: "100%", minWidth: 0, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 11, padding: 11, borderRadius: 14, border: "1px solid " + (chosen ? "rgba(116,220,165,.58)" : "rgba(116,220,165,.12)"), background: chosen ? "rgba(22,163,74,.16)" : "rgba(2,15,8,.32)", color: "#e8f5ec", textAlign: "start" }}>
                    {person.avatar_url ? <img src={person.avatar_url} alt="" style={{ width: 44, height: 44, flex: "0 0 44px", borderRadius: "50%", objectFit: "cover" }}/> : <span style={{ width: 44, height: 44, flex: "0 0 44px", borderRadius: "50%", display: "grid", placeItems: "center", background: "rgba(34,197,94,.14)" }}><Users size={18}/></span>}
                    <span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: "block", fontSize: 14 }}>{person.display_name || person.username || (translateGroup(language, "مستخدم", "User"))}</strong><small style={{ opacity: .65 }}>@{person.username || "—"}</small></span>
                    <span style={{ width: 27, height: 27, borderRadius: 8, display: "grid", placeItems: "center", background: chosen ? "#16a34a" : "rgba(255,255,255,.06)", color: "#fff" }}>{chosen ? "✓" : <Plus size={15}/>}</span>
                  </button>;
                }) : <p style={{ color: "#9db9a8", fontSize: 13 }}>{translateGroup(language, "لا توجد حسابات مطابقة.", "No matching accounts.")}</p>}
              </section>}
            </div></div>
          </div>}
          <form onSubmit={event => { event.preventDefault(); void createGroup(); }} style={{ ...createGroupForm, flex: "1 1 auto", minHeight: 0, overflowY: "auto", maxHeight: "none", padding: "14px 16px calc(28px + env(safe-area-inset-bottom))", gap: 9, overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}>
            <input ref={createGroupAvatarInputRef} type="file" accept="image/*" hidden onChange={event => { const file = event.target.files?.[0] || null; if (file && file.size > 8 * 1024 * 1024) { setError(translateGroup(language, "حجم الصورة يجب ألا يتجاوز 8 ميغابايت.", "Image must be 8 MB or smaller.")); event.target.value = ""; return; } setCreateGroupAvatar(file); setCreateGroupAvatarPreview(file ? URL.createObjectURL(file) : ""); setError(""); }}/>
            <button type="button" onClick={() => createGroupAvatarInputRef.current?.click()} style={{ ...createGroupIcon, width: 66, minWidth: 66, height: 66, minHeight: 66, maxHeight: 66, flex: "0 0 66px", borderRadius: 20, alignSelf: "center", padding: 0, overflow: "hidden", cursor: "pointer", border: "1px dashed rgba(133,235,174,.48)", boxShadow: "0 8px 20px rgba(0,0,0,.18)" }}>{createGroupAvatarPreview ? <img src={createGroupAvatarPreview} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }}/> : <Users size={34}/>}</button>
            <small style={{ textAlign: "center", color: "#9be8bd", marginTop: -5 }}>{translateGroup(language, "إضافة صورة للقروب (اختياري)", "Add group photo (optional)")}</small>
            <h2 style={{ margin: "2px 0 0", fontSize: 19, textAlign: "center", letterSpacing: "-.2px" }}>{translateGroup(language, "أنشئ مجموعتك", "Create your group")}</h2>
            <p style={{ margin: "0 0 3px", color: "#9db9a8", fontSize: 12, lineHeight: 1.55, textAlign: "center" }}>{translateGroup(language, "اختر اسماً وأضف التفاصيل والأعضاء.", "Choose a name and add details and members.")}</p>
            <label htmlFor="livora-create-group-name" style={createGroupLabel}>{translateGroup(language, "اسم القروب", "Group name")}</label>
            <input id="livora-create-group-name" value={groupName} onChange={event => setGroupName(event.target.value)} maxLength={80} placeholder={translateGroup(language, "اكتب اسم القروب...", "Enter group name...")} style={fieldStyle}/>
            <small style={{ color: "#83a18f", textAlign: "end", fontSize: 11 }}>{groupName.length}/80</small>
            <label htmlFor="livora-create-group-description" style={createGroupLabel}>{translateGroup(language, "وصف القروب (اختياري)", "Group description (optional)")}</label>
            <textarea id="livora-create-group-description" value={groupDescription} onChange={event => setGroupDescription(event.target.value)} maxLength={240} rows={3} placeholder={translateGroup(language, "عن ماذا يتحدث هذا القروب؟", "What is this group about?")} style={{ ...fieldStyle, height: "auto", minHeight: 82, maxHeight: 120, resize: "vertical" }}/>
            <small style={{ color: "#83a18f", textAlign: "end", fontSize: 11 }}>{groupDescription.length}/240</small>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <div><strong style={{ display: "block", fontSize: 14 }}>{translateGroup(language, "إضافة الأعضاء", "Add members")}</strong><small style={{ color: "#91b5a0", fontSize: 11 }}>{translateGroup(language, "اضغط على البحث لاختيار أصدقائك أو أي عضو", "Tap search to choose friends or any member")}</small></div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}><button type="button" onClick={() => { setCreateMemberSearch(""); setCreateMemberResults([]); setShowMemberSearchPage(true); }} aria-label={translateGroup(language, "البحث عن أي عضو", "Search all members")} title={translateGroup(language, "البحث عن أي عضو", "Search all members")} style={{ width: 42, height: 42, minWidth: 42, minHeight: 42, maxWidth: 42, maxHeight: 42, flex: "0 0 42px", alignSelf: "center", padding: 0, boxSizing: "border-box", borderRadius: 13, border: "1px solid rgba(116,220,165,.22)", background: "rgba(34,197,94,.12)", color: "#a8f0c5", display: "grid", placeItems: "center" }}><Search size={19}/></button><span style={{ fontSize: 12, fontWeight: 800, color: "#a8f0c5", background: "rgba(49,190,119,.14)", border: "1px solid rgba(116,220,165,.18)", borderRadius: 20, padding: "6px 10px", whiteSpace: "nowrap" }}>{selectedCreateMemberIds.length} {translateGroup(language, "محدد", "selected")}</span></div>
            </div>
            <section style={{ display: "flex", alignItems: "center", gap: 12, padding: 13, borderRadius: 16, border: "1px solid rgba(116,220,165,.15)", background: "rgba(8,29,17,.68)" }}>
              <span style={{ width: 40, height: 40, flex: "0 0 40px", borderRadius: 13, display: "grid", placeItems: "center", background: "rgba(34,197,94,.13)", color: "#9be8bd" }}><LockKeyhole size={19}/></span>
              <span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: "block", fontSize: 13 }}>{translateGroup(language, "خصوصية القروب", "Group privacy")}</strong><small style={{ display: "block", marginTop: 3, color: "#91b5a0", fontSize: 11, lineHeight: 1.5 }}>{translateGroup(language, "هذا القروب خاص دائماً؛ لا يمكن لغير الأعضاء رؤية المحادثات أو المحتوى.", "This group is private. Only members can view its conversations and content.")}</small></span>
              <span style={{ fontSize: 10, color: "#a8f0c5", border: "1px solid rgba(116,220,165,.2)", background: "rgba(34,197,94,.1)", borderRadius: 20, padding: "5px 8px", whiteSpace: "nowrap" }}>{translateGroup(language, "خاص دائماً", "Always private")}</span>
            </section>
            <section style={{ padding: 14, borderRadius: 18, border: "1px solid rgba(116,220,165,.2)", background: "linear-gradient(145deg,rgba(16,54,32,.72),rgba(5,23,13,.72))" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, color: "#a8f0c5", fontSize: 11, fontWeight: 800, marginBottom: 11 }}><Eye size={15}/>{translateGroup(language, "معاينة القروب", "Group preview")}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {createGroupAvatarPreview ? <img src={createGroupAvatarPreview} alt="" style={{ width: 54, height: 54, flex: "0 0 54px", borderRadius: 17, objectFit: "cover" }}/> : <span style={{ width: 54, height: 54, flex: "0 0 54px", borderRadius: 17, display: "grid", placeItems: "center", background: "rgba(34,197,94,.16)", color: "#9be8bd" }}><Users size={23}/></span>}
                <span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 14 }}>{groupName.trim() || (translateGroup(language, "اسم القروب", "Group name"))}</strong><small style={{ display: "block", marginTop: 4, color: "#9db9a8", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 11 }}>{groupDescription.trim() || (translateGroup(language, "لا يوجد وصف", "No description"))}</small><small style={{ display: "block", marginTop: 4, color: "#a8f0c5", fontSize: 10 }}>{selectedCreateMemberIds.length + 1} {translateGroup(language, "أعضاء (معك)", "members (including you)")}</small></span>
              </div>
            </section>
            {error && <p role="alert" style={{ color: "#fca5a5", fontSize: 13 }}>{error}</p>}
            <button type="submit" disabled={!groupName.trim() || busy} style={{ ...createGroupSubmit, position: "relative", bottom: "auto", zIndex: 1, flexShrink: 0, width: "100%", marginTop: 8, marginBottom: 0, borderRadius: 14, boxShadow: "0 8px 22px rgba(8,115,58,.2)", opacity: !groupName.trim() || busy ? .55 : 1 }}>{busy ? (translateGroup(language, "جارٍ الإنشاء...", "Creating...")) : <><Plus size={18}/>{translateGroup(language, "إنشاء القروب", "Create group")}</>}</button>
          </form>
        </div>
      </div>}
      {groups.map(group => <div key={group.id} className="chat-conversation-item" style={groupConversationItem}>
        <button type="button" className="chat-conversation-open" onClick={() => { setSelected(group); setError(""); }}>
          <span className="chat-avatar" style={{ overflow: "hidden", padding: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{group.avatar_url ? <img src={group.avatar_url} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }} /> : <Users size={19}/>}</span>
          <span className="chat-conversation-meta"><strong>{group.name}</strong><small className="chat-last-message-preview">{translateGroup(language, "محادثة جماعية", "Group conversation")}</small></span>
          <span className="chat-conversation-side"><Users size={16}/></span>
        </button>
      </div>)}
    </>}
    {pendingAdd && <div role="alertdialog" aria-modal="true" aria-labelledby="group-block-warning-title" style={warningOverlay}>
      <div style={warningCard}>
        <strong id="group-block-warning-title" style={{ color: "#fbbf24", fontSize: 15 }}>
          {translateGroup(language, "تنبيه: يوجد حظر بين أعضاء القروب", "Warning: a block exists with a group member")}
        </strong>
        <p style={{ margin: "8px 0 12px", fontSize: 13, opacity: .85 }}>
          {translateGroup(language, "يمكنك المتابعة وإضافة الشخص، لكن انتبه أن الحسابات التالية مرتبطة بحظر مع أحد أعضاء القروب:", "You can continue and add this person, but these accounts have a block relationship with a group member:")}
        </p>
        <div style={{ display: "grid", gap: 9, maxHeight: 180, overflowY: "auto" }}>
          {blockConflicts.map(person => <div key={person.id} style={conflictPerson}>
            {person.avatar_url ? <img src={person.avatar_url} alt="" style={conflictAvatar}/> : <span style={conflictAvatar}><Users size={17}/></span>}
            <span style={{ minWidth: 0, flex: 1 }}>
              <strong style={{ display: "block" }}>{person.display_name || person.username || (translateGroup(language, "مستخدم", "User"))}</strong>
              <small style={{ opacity: .7 }}>@{person.username || "—"}</small>
            </span>
          </div>)}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 15 }}>
          <button type="button" disabled={busy} onClick={() => void confirmAddMember(pendingAdd)} style={{ ...sendButton, flex: 1 }}>
            {busy ? (translateGroup(language, "جارٍ الإضافة...", "Adding...")) : (translateGroup(language, "متابعة وإضافة", "Continue and add"))}
          </button>
          <button type="button" disabled={busy} onClick={() => { setPendingAdd(null); setBlockConflicts([]); }} style={{ ...iconButton, padding: "10px 14px" }}>
            {translateGroup(language, "إلغاء", "Cancel")}
          </button>
        </div>
      </div>
    </div>}
    {pendingLeaveGroup && <div role="alertdialog" aria-modal="true" aria-labelledby="leave-group-confirm-title" style={{ position: "fixed", inset: 0, zIndex: 11002, display: "flex", alignItems: "center", justifyContent: "center", padding: 22, background: "rgba(0,8,4,.8)", backdropFilter: "blur(9px)" }}>
      <div style={{ width: "100%", maxWidth: 390, boxSizing: "border-box", padding: 22, borderRadius: 22, border: "1px solid rgba(42,190,125,.22)", background: "linear-gradient(160deg,#10291d,#07170f)", boxShadow: "0 22px 70px rgba(0,0,0,.52)" }}>
        <button type="button" aria-label={translateGroup(language, "رجوع", "Back")} onClick={() => setPendingLeaveGroup(false)} style={{ width: 50, minWidth: 50, maxWidth: 50, height: 50, minHeight: 50, maxHeight: 50, flex: "0 0 50px", boxSizing: "border-box", padding: 0, borderRadius: 16, display: "grid", placeItems: "center", margin: "0 0 15px 0", lineHeight: 1, color: "#7de0ad", background: "rgba(24,170,100,.14)", border: "1px solid rgba(125,224,173,.12)", cursor: "pointer", appearance: "none" }}><ArrowRight size={24}/></button>
        <strong id="leave-group-confirm-title" style={{ display: "block", fontSize: 19, color: "#f2fff6" }}>{translateGroup(language, "مغادرة القروب؟", "Leave this group?")}</strong>
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "16px 0", padding: 12, borderRadius: 15, background: "rgba(255,255,255,.045)", border: "1px solid rgba(255,255,255,.07)" }}>
          {selected?.avatar_url ? <img src={selected.avatar_url} alt="" style={{ width: 48, height: 48, borderRadius: 14, objectFit: "cover" }}/> : <span style={{ width: 48, height: 48, borderRadius: 14, display: "grid", placeItems: "center", background: "rgba(246,199,121,.12)", color: "#f6c779" }}><Users size={22}/></span>}
          <span style={{ minWidth: 0 }}><strong style={{ display: "block", color: "#fff" }}>{selected?.name}</strong><small style={{ color: "#b8c9bd" }}>{translateGroup(language, "مغادرة المجموعة", "Group membership")}</small></span>
        </div>
        <p style={{ margin: "0 0 18px", fontSize: 13, lineHeight: 1.8, color: "#c5d3c9" }}>{groupMembers.find(member => member.id === userId)?.role === "owner"
          ? (translateGroup(language, "بمغادرتك سيتم نقل الملكية تلقائياً إلى أقدم مشرف، أو أقدم عضو إذا لم يوجد مشرف. إذا كنت العضو الوحيد فلن تتمكن من المغادرة.", "Ownership will transfer to the longest-serving admin, or member if there is no admin. You cannot leave if you are the only member."))
          : (translateGroup(language, "ستتم إزالتك من أعضاء القروب ولن تتمكن من متابعة المحادثة إلا إذا تمت إضافتك مجدداً.", "You will be removed from the group and will no longer be able to participate unless added again."))}</p>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 12, width: "100%" }}>
          <button type="button" disabled={busy} onClick={() => void confirmLeaveGroup()} style={{ ...sendButton, flex: "1 1 0", width: "100%", minWidth: 0, minHeight: 48, height: 48, padding: "0 8px", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", wordBreak: "keep-all", lineHeight: 1.2, fontSize: 13, fontWeight: 650, fontFamily: "inherit", background: "linear-gradient(135deg,#dc3545,#a91f32)", border: "1px solid rgba(255,120,135,.35)", color: "#fff7f7" }}>{busy ? (translateGroup(language, "جارٍ التنفيذ...", "Working...")) : (translateGroup(language, "المغادرة", "Leave"))}</button>
          <button type="button" disabled={busy} onClick={() => setPendingLeaveGroup(false)} style={{ ...iconButton, width: "100%", minWidth: 0, minHeight: 52, padding: "0 10px", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", lineHeight: 1.2, fontSize: 14 }}>{translateGroup(language, "إلغاء", "Cancel")}</button>
        </div>
      </div>
    </div>}
    {pendingDeleteGroup && <div role="alertdialog" aria-modal="true" aria-labelledby="delete-group-confirm-title" style={{ position: "fixed", inset: 0, zIndex: 11001, display: "flex", alignItems: "center", justifyContent: "center", padding: 22, background: "rgba(0,8,4,.8)", backdropFilter: "blur(9px)" }}>
      <div style={{ width: "100%", maxWidth: 390, padding: 22, borderRadius: 22, border: "1px solid rgba(248,113,113,.28)", background: "linear-gradient(160deg,#251513,#100b0b)", boxShadow: "0 22px 70px rgba(0,0,0,.52)" }}>
        <button type="button" aria-label={translateGroup(language, "رجوع", "Back")} onClick={() => setPendingDeleteGroup(false)} style={{ width: 50, minWidth: 50, maxWidth: 50, height: 50, minHeight: 50, maxHeight: 50, flex: "0 0 50px", boxSizing: "border-box", padding: 0, borderRadius: 16, display: "grid", placeItems: "center", margin: "0 0 15px 0", color: "#fca5a5", background: "rgba(248,113,113,.13)", border: "1px solid rgba(248,113,113,.18)", cursor: "pointer", appearance: "none" }}><ArrowRight size={24} strokeWidth={2.2}/></button>
        <strong id="delete-group-confirm-title" style={{ display: "block", fontSize: 19, color: "#fff1f1" }}>{translateGroup(language, "حذف القروب نهائياً؟", "Delete group permanently?")}</strong>
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "16px 0", padding: 12, borderRadius: 15, background: "rgba(255,255,255,.045)", border: "1px solid rgba(255,255,255,.07)" }}>
          {selected?.avatar_url ? <img src={selected.avatar_url} alt="" style={{ width: 48, height: 48, borderRadius: 14, objectFit: "cover" }}/> : <span style={{ width: 48, height: 48, borderRadius: 14, display: "grid", placeItems: "center", background: "rgba(248,113,113,.12)", color: "#fca5a5" }}><Users size={22}/></span>}
          <span style={{ minWidth: 0 }}><strong style={{ display: "block", color: "#fff" }}>{selected?.name}</strong><small style={{ color: "#c4a7a7" }}>{translateGroup(language, "مجموعة · حذف نهائي", "Group · Permanent deletion")}</small></span>
        </div>
        <p style={{ margin: "0 0 18px", fontSize: 13, lineHeight: 1.8, color: "#d6bcbc" }}>{translateGroup(language, "سيتم حذف المجموعة وجميع أعضائها ورسائلها نهائياً. لا يمكن التراجع عن هذا الإجراء.", "The group, all its members and messages will be permanently deleted. This action cannot be undone.")}</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, width: "100%" }}>
          <button type="button" disabled={busy} onClick={() => void confirmDeleteGroup()} style={{ ...sendButton, width: "100%", minWidth: 0, maxWidth: "none", flex: "1 1 0", height: 48, minHeight: 48, maxHeight: 48, padding: "0 6px", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", overflow: "hidden", lineHeight: 1, fontSize: 13, fontWeight: 600, fontFamily: "inherit", background: "linear-gradient(135deg,#dc3545,#a91f32)", border: "1px solid rgba(255,120,135,.35)", color: "#fff7f7" }}>{busy ? (translateGroup(language, "جارٍ الحذف...", "Deleting...")) : (translateGroup(language, "حذف نهائياً", "Delete permanently"))}</button>
          <button type="button" disabled={busy} onClick={() => setPendingDeleteGroup(false)} style={{ ...iconButton, width: "100%", minWidth: 0, height: 48, minHeight: 48, maxHeight: 48, padding: "0 6px", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", lineHeight: 1, fontSize: 14, fontWeight: 500, fontFamily: "inherit" }}>{translateGroup(language, "إلغاء", "Cancel")}</button>
        </div>
      </div>
    </div>}
    {pendingManage && <div role="alertdialog" aria-modal="true" aria-labelledby="group-manage-confirm-title" style={{ position: "fixed", inset: 0, zIndex: 11000, display: "flex", alignItems: "center", justifyContent: "center", padding: 22, background: "rgba(0,8,4,.78)", backdropFilter: "blur(8px)" }}>
      <div style={{ width: "100%", maxWidth: 390, padding: 22, borderRadius: 22, border: "1px solid rgba(120,220,165,.24)", background: "linear-gradient(160deg,#102b1d,#07170f)", boxShadow: "0 22px 70px rgba(0,0,0,.48)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 15 }}>
          <button type="button" aria-label={translateGroup(language, "رجوع", "Back")} disabled={busy} onClick={() => setPendingManage(null)} style={{ appearance: "none", border: "1px solid rgba(116,220,165,.18)", borderRadius: 14, background: "rgba(20,65,42,.35)", color: "#91e5b6", width: 48, minWidth: 48, maxWidth: 48, height: 48, minHeight: 48, maxHeight: 48, padding: 0, display: "grid", placeItems: "center", cursor: busy ? "default" : "pointer" }}><ArrowRight size={23} strokeWidth={2.2}/></button>
          <div style={{ width: 48, height: 48, borderRadius: 16, display: "grid", placeItems: "center", color: pendingManage.action === "remove" ? "#fca5a5" : "#9be8bd", background: pendingManage.action === "remove" ? "rgba(248,113,113,.12)" : "rgba(49,190,119,.13)" }}>
            {pendingManage.action === "remove" ? <Trash2 size={23}/> : pendingManage.action === "promote" ? <Crown size={23}/> : <Users size={23}/>}
          </div>
        </div>
        <strong id="group-manage-confirm-title" style={{ display: "block", fontSize: 18, color: "#effcf3" }}>
          {pendingManage.action === "remove" ? (translateGroup(language, "إزالة العضو من المجموعة؟", "Remove member?")) : pendingManage.action === "promote" ? (translateGroup(language, "ترقية إلى مشرف؟", "Promote to admin?")) : (translateGroup(language, "إرجاع المشرف إلى عضو؟", "Change admin to member?"))}
        </strong>
        <div style={{ display: "flex", alignItems: "center", gap: 11, margin: "16px 0", padding: 12, borderRadius: 15, background: "rgba(255,255,255,.045)", border: "1px solid rgba(255,255,255,.07)" }}>
          {pendingManage.member.avatar_url ? <img src={pendingManage.member.avatar_url} alt="" style={{ width: 46, height: 46, borderRadius: "50%", objectFit: "cover" }}/> : <span style={{ width: 46, height: 46, borderRadius: "50%", display: "grid", placeItems: "center", background: "rgba(49,190,119,.14)", color: "#9be8bd" }}><Users size={20}/></span>}
          <span style={{ minWidth: 0 }}><strong style={{ display: "block", color: "#e8f5ec" }}>{pendingManage.member.display_name || pendingManage.member.username || (translateGroup(language, "مستخدم", "User"))}</strong><small style={{ opacity: .65 }}>@{pendingManage.member.username || "—"}</small></span>
        </div>
        <p style={{ margin: "0 0 18px", fontSize: 13, lineHeight: 1.7, color: "#a9c5b4" }}>
          {pendingManage.action === "remove" ? (translateGroup(language, "لن يتمكن هذا الشخص من متابعة محادثة المجموعة بعد إزالته.", "This person will no longer be able to participate in this group.")) : pendingManage.action === "promote" ? (translateGroup(language, "سيحصل هذا العضو على صلاحيات إدارة أعضاء المجموعة.", "This member will gain group member management permissions.")) : (translateGroup(language, "سيفقد هذا الشخص صلاحيات المشرف وسيبقى عضواً في المجموعة.", "This person will lose admin permissions and remain a group member."))}
        </p>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" disabled={busy} onClick={() => void confirmManageMember()} style={{ ...sendButton, flex: 1, minHeight: 46 }}>{busy ? (translateGroup(language, "جارٍ التنفيذ...", "Working...")) : (translateGroup(language, "تأكيد", "Confirm"))}</button>
          <button type="button" disabled={busy} onClick={() => setPendingManage(null)} style={{ ...iconButton, flex: 1, minHeight: 46 }}>{translateGroup(language, "إلغاء", "Cancel")}</button>
        </div>
      </div>
    </div>}
    {error && <p role="alert" style={{ color: "#f87171", fontSize: 12, margin: "9px 0 0" }}>{error}</p>}
  </section>;
}

const createGroupOverlay: React.CSSProperties = { position: "fixed", inset: 0, zIndex: 10120, display: "flex", flexDirection: "column", background: "radial-gradient(ellipse at 50% -15%,rgba(23,111,65,.22),transparent 48%),#040d08", color: "#e8f5ec" };
const createGroupScreen: React.CSSProperties = { width: "100%", maxWidth: 620, height: "100dvh", minHeight: 0, margin: "0 auto", display: "flex", flexDirection: "column", overflow: "hidden", background: "linear-gradient(160deg,rgba(7,25,15,.98),rgba(3,13,8,.99))" };
const createGroupHeader: React.CSSProperties = { display: "flex", alignItems: "center", gap: 10, minHeight: 64, padding: "8px 17px", borderBottom: "1px solid rgba(116,220,165,.12)", background: "rgba(5,20,12,.92)", boxShadow: "0 8px 28px rgba(0,0,0,.12)" };
const createGroupForm: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 10, width: "100%", maxWidth: 540, minHeight: 0, boxSizing: "border-box", margin: "0 auto", padding: "14px 16px 18px" };
const createGroupIcon: React.CSSProperties = { width: 72, height: 72, borderRadius: 22, display: "grid", placeItems: "center", color: "#9be8bd", background: "linear-gradient(145deg,rgba(22,163,74,.25),rgba(20,65,42,.38))", border: "1px solid rgba(116,220,165,.2)" };
const createGroupLabel: React.CSSProperties = { color: "#d2e8d9", fontSize: 13, fontWeight: 750, marginBottom: -3 };
const createGroupSubmit: React.CSSProperties = { appearance: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 9, width: "100%", minHeight: 54, marginTop: 8, border: "1px solid rgba(140,255,188,.18)", borderRadius: 16, background: "linear-gradient(135deg,#18a957,#08733a)", boxShadow: "0 9px 24px rgba(8,115,58,.22)", color: "#fff", fontSize: 15, fontWeight: 800 };
const groupListShell: React.CSSProperties = { display: "contents" };
const groupToolbar: React.CSSProperties = { display: "flex", justifyContent: "flex-start", alignItems: "center", padding: "5px 0", margin: "0 0 4px" };
const groupConversationItem: React.CSSProperties = { width: "100%" };
const fullScreenShell: React.CSSProperties = { position: "fixed", inset: 0, zIndex: 10050, width: "100%", height: "100dvh", boxSizing: "border-box", margin: 0, padding: "max(4px, env(safe-area-inset-top)) 0 max(5px, env(safe-area-inset-bottom))", border: 0, borderRadius: 0, background: "#06100b", display: "flex", flexDirection: "column", overflow: "hidden" };
const chatHeaderBack: React.CSSProperties = { appearance: "none", border: 0, width: 44, minWidth: 44, maxWidth: 44, height: 44, minHeight: 44, maxHeight: 44, padding: 0, borderRadius: "50%", background: "rgba(20,65,42,.3)", color: "#91e5b6", display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 44px" };
const chatHeaderAvatar: React.CSSProperties = { width: 56, height: 56, borderRadius: "50%", background: "rgba(34,197,94,.14)", color: "#83e6ae", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 };
const chatHeaderMore: React.CSSProperties = { appearance: "none", border: 0, width: 44, minWidth: 44, maxWidth: 44, height: 44, minHeight: 44, maxHeight: 44, padding: 0, borderRadius: "50%", background: "rgba(20,65,42,.3)", color: "#91e5b6", display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 44px" };
const groupHeader: React.CSSProperties = { display: "flex", alignItems: "center", gap: 11, minHeight: 76, padding: "9px 17px", margin: 0, borderRadius: 0, background: "rgba(5,24,15,.96)", borderBottom: "1px solid rgba(116,220,165,.16)", flexShrink: 0 };
const messagesPanel: React.CSSProperties = { flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, padding: "14px 16px", margin: 0, borderRadius: 0, background: "#03120b", border: 0, overscrollBehavior: "contain" };
const groupActionsPanel: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 2, width: "min(260px, calc(100% - 28px))", margin: "8px auto 4px 14px", padding: 5, borderRadius: 13, background: "rgba(7,30,19,.98)", border: "1px solid rgba(116,220,165,.2)", boxShadow: "0 8px 24px rgba(0,0,0,.28)", alignSelf: "flex-end", flexShrink: 0 };
const groupActionButton: React.CSSProperties = { appearance: "none", width: "100%", minWidth: 0, minHeight: 46, padding: "9px 12px", display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 11, border: 0, borderRadius: 9, background: "transparent", color: "#d5eee0", fontSize: 14, fontWeight: 600, lineHeight: 1.3, whiteSpace: "nowrap", direction: "inherit", textAlign: "start" };
const groupActionIcon: React.CSSProperties = { color: "#79d9a4", flex: "0 0 auto", width: 19, height: 19, opacity: .95 };
const composerStyle: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6, margin: 0, padding: "9px 12px max(10px, env(safe-area-inset-bottom))", borderRadius: 0, background: "rgba(3,19,11,.98)", borderTop: "1px solid rgba(116,220,165,.15)", flexShrink: 0 };
const composerTools: React.CSSProperties = { display: "flex", alignItems: "center", gap: 8, minWidth: 0, width: "100%", direction: "rtl" };
const attachmentPreview: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "6px 8px", borderRadius: 9, background: "rgba(255,255,255,.06)", fontSize: 12 };
const managementActions: React.CSSProperties = { display: "grid", gap: 8, borderTop: "1px solid rgba(255,255,255,.1)", paddingTop: 12, marginTop: 6 };
const iconButton: React.CSSProperties = { appearance: "none", border: "1px solid rgba(116,220,165,.18)", borderRadius: 14, background: "rgba(20,65,42,.35)", color: "#91e5b6", width: 46, minWidth: 46, maxWidth: 46, height: 46, minHeight: 46, maxHeight: 46, padding: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "0 0 46px" };
const fieldStyle: React.CSSProperties = { appearance: "none", display: "block", minWidth: 0, width: "100%", boxSizing: "border-box", border: "1px solid rgba(116,220,165,.16)", borderRadius: 18, background: "rgba(255,255,255,.035)", color: "inherit", padding: "12px 15px", outline: "none", fontSize: 15, height: 48, minHeight: 48, maxHeight: 48 };
const createButton: React.CSSProperties = { width: "auto", minWidth: 0, maxWidth: "fit-content", flex: "0 0 auto", border: 0, borderRadius: 10, background: "#16a34a", color: "#fff", padding: "8px 12px", display: "inline-flex", gap: 6, alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", fontSize: 13, fontWeight: 700 };
const sendButton: React.CSSProperties = { appearance: "none", border: 0, borderRadius: 14, background: "#087b3c", color: "#fff", width: 48, minWidth: 48, maxWidth: 48, height: 48, minHeight: 48, maxHeight: 48, padding: 0, flex: "0 0 48px", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 };
const personButton: React.CSSProperties = { width: "100%", border: "1px solid rgba(255,255,255,.08)", borderRadius: 10, background: "rgba(255,255,255,.04)", color: "inherit", padding: 10, display: "flex", alignItems: "center", gap: 8, textAlign: "start" };

const warningOverlay: React.CSSProperties = { position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: 18 };
const warningCard: React.CSSProperties = { width: "100%", maxWidth: 390, border: "1px solid rgba(251,191,36,.35)", borderRadius: 16, background: "#101813", color: "#f8fafc", padding: 17, boxShadow: "0 18px 60px rgba(0,0,0,.45)" };
const conflictPerson: React.CSSProperties = { display: "flex", alignItems: "center", gap: 10, borderRadius: 11, padding: 9, background: "rgba(255,255,255,.05)" };
const conflictAvatar: React.CSSProperties = { width: 42, height: 42, borderRadius: "50%", objectFit: "cover", background: "rgba(255,255,255,.1)", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };

const managementOverlay: React.CSSProperties = { position: "fixed", inset: 0, zIndex: 10080, display: "flex", flexDirection: "column", background: "#06120b", color: "#e8f5ec", overflow: "hidden" };
const managementScreenHeader: React.CSSProperties = { display: "flex", alignItems: "center", gap: 12, minHeight: 70, padding: "8px 15px", background: "#071b11", borderBottom: "1px solid rgba(116,220,165,.16)", flexShrink: 0 };
const managementScreenContent: React.CSSProperties = { flex: 1, minHeight: 0, overflowY: "auto", padding: "16px 14px max(24px, env(safe-area-inset-bottom))", display: "block", overscrollBehavior: "contain" };
const managementPanel: React.CSSProperties = { display: "grid", gap: 11, width: "100%", maxWidth: 680, boxSizing: "border-box", padding: 18, margin: "0 auto", borderRadius: 20, background: "linear-gradient(155deg, rgba(13,34,24,.98), rgba(7,22,15,.98))", border: "1px solid rgba(116,220,165,.16)", boxShadow: "0 12px 34px rgba(0,0,0,.18)" };
const avatarPickerRow: React.CSSProperties = { display: "grid", gap: 7, padding: 10, borderRadius: 15, background: "rgba(255,255,255,.025)", border: "1px solid rgba(116,220,165,.1)" };
const avatarPickerButton: React.CSSProperties = { appearance: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 52, width: "100%", padding: "0 14px", borderRadius: 13, border: "1px solid rgba(116,220,165,.24)", background: "linear-gradient(135deg, rgba(22,101,52,.32), rgba(12,45,29,.5))", color: "#a7f3c5", fontSize: 14, fontWeight: 700, boxSizing: "border-box" };
const avatarFileName: React.CSSProperties = { display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: .72, fontSize: 12, padding: "2px 5px" };
const groupSaveButton: React.CSSProperties = { appearance: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, width: "100%", minHeight: 52, height: 52, padding: "0 16px", marginTop: 3, border: 0, borderRadius: 14, background: "linear-gradient(135deg, #159447, #08733a)", color: "#fff", fontSize: 15, fontWeight: 750, boxShadow: "0 5px 16px rgba(8,115,58,.22)", boxSizing: "border-box" };
const managementLabel: React.CSSProperties = { display: "block", fontSize: 13, fontWeight: 650, color: "#b8d9c5", marginTop: 5, marginBottom: -3 };
const memberRow: React.CSSProperties = { display: "flex", alignItems: "center", gap: 9, padding: "9px 0", borderBottom: "1px solid rgba(255,255,255,.06)" };
const memberAvatar: React.CSSProperties = { width: 36, height: 36, borderRadius: "50%", objectFit: "cover", background: "rgba(34,197,94,.12)", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };
const miniAction: React.CSSProperties = { border: "1px solid rgba(255,255,255,.12)", borderRadius: 8, background: "rgba(34,197,94,.1)", color: "#86efac", padding: 7, display: "inline-flex", alignItems: "center", justifyContent: "center" };

const leaveButton: React.CSSProperties = { appearance: "none", display: "flex", alignItems: "center", justifyContent: "center", width: "100%", minHeight: 54, height: 54, boxSizing: "border-box", marginTop: 10, border: "1px solid rgba(248,113,113,.28)", borderRadius: 14, background: "rgba(248,113,113,.07)", color: "#fca5a5", padding: "0 16px", fontSize: 14, fontWeight: 700 };

const deleteGroupButton: React.CSSProperties = { appearance: "none", display: "flex", alignItems: "center", justifyContent: "center", width: "100%", minHeight: 54, height: 54, boxSizing: "border-box", marginTop: 8, border: "1px solid rgba(248,113,113,.42)", borderRadius: 14, background: "linear-gradient(135deg, rgba(127,29,29,.28), rgba(69,10,10,.28))", color: "#fca5a5", padding: "0 16px", fontSize: 14, fontWeight: 800 };
