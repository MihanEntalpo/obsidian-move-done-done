import { getLanguage } from "obsidian";

const translations = {
	en: {
		commandMoveCompletedTopLevelTasksDown: "Move completed top-level tasks down",
		doneMarkersDesc:
			"Comma-separated one-character markers treated as completed. Space is not allowed.",
		doneMarkersName: "Done markers",
		insertBeforeExistingDoneTailDesc:
			"Keep existing completed tasks at the bottom and insert newly moved tasks above them.",
		insertBeforeExistingDoneTailName: "Insert moved tasks before old completed tail",
		noticeMovedOne: "Move Done Down: moved {{count}} completed top-level task block.",
		noticeMovedOther: "Move Done Down: moved {{count}} completed top-level task blocks.",
		noticeNothingMoved: "Move Done Down: no completed top-level task blocks to move.",
		showNoticesDesc: "Show a notice after running the command.",
		showNoticesName: "Show notices",
	},
	ru: {
		commandMoveCompletedTopLevelTasksDown: "Переместить выполненные задачи верхнего уровня вниз",
		doneMarkersDesc:
			"Односимвольные маркеры выполненных задач через запятую. Пробел использовать нельзя.",
		doneMarkersName: "Маркеры выполнения",
		insertBeforeExistingDoneTailDesc:
			"Оставлять старые выполненные задачи внизу и вставлять новые перемещенные задачи над ними.",
		insertBeforeExistingDoneTailName: "Вставлять перемещенные задачи перед старым хвостом",
		noticeMovedOne: "Move Done Down: перемещен {{count}} блок выполненной задачи верхнего уровня.",
		noticeMovedOther: "Move Done Down: перемещено блоков выполненных задач верхнего уровня: {{count}}.",
		noticeNothingMoved: "Move Done Down: нет выполненных блоков задач верхнего уровня для перемещения.",
		showNoticesDesc: "Показывать уведомление после запуска команды.",
		showNoticesName: "Показывать уведомления",
	},
	zh: {
		commandMoveCompletedTopLevelTasksDown: "将已完成的顶层任务移到底部",
		doneMarkersDesc: "以逗号分隔的一字符标记会被视为已完成。不允许使用空格。",
		doneMarkersName: "完成标记",
		insertBeforeExistingDoneTailDesc:
			"保留底部已有的已完成任务，并将新移动的任务插入到它们上方。",
		insertBeforeExistingDoneTailName: "将移动的任务插入到旧完成任务尾部之前",
		noticeMovedOne: "Move Done Down：已移动 {{count}} 个已完成的顶层任务块。",
		noticeMovedOther: "Move Done Down：已移动 {{count}} 个已完成的顶层任务块。",
		noticeNothingMoved: "Move Done Down：没有可移动的已完成顶层任务块。",
		showNoticesDesc: "运行命令后显示通知。",
		showNoticesName: "显示通知",
	},
	de: {
		commandMoveCompletedTopLevelTasksDown: "Erledigte Aufgaben auf oberster Ebene nach unten verschieben",
		doneMarkersDesc:
			"Durch Kommas getrennte einstellige Marker, die als erledigt gelten. Leerzeichen sind nicht erlaubt.",
		doneMarkersName: "Erledigt-Marker",
		insertBeforeExistingDoneTailDesc:
			"Vorhandene erledigte Aufgaben unten behalten und neu verschobene Aufgaben darüber einfügen.",
		insertBeforeExistingDoneTailName: "Verschobene Aufgaben vor dem alten Erledigt-Bereich einfügen",
		noticeMovedOne: "Move Done Down: {{count}} erledigten Aufgabenblock auf oberster Ebene verschoben.",
		noticeMovedOther: "Move Done Down: {{count}} erledigte Aufgabenblöcke auf oberster Ebene verschoben.",
		noticeNothingMoved:
			"Move Done Down: keine erledigten Aufgabenblöcke auf oberster Ebene zum Verschieben gefunden.",
		showNoticesDesc: "Nach dem Ausführen des Befehls eine Benachrichtigung anzeigen.",
		showNoticesName: "Benachrichtigungen anzeigen",
	},
	fr: {
		commandMoveCompletedTopLevelTasksDown: "Déplacer les tâches terminées de premier niveau vers le bas",
		doneMarkersDesc:
			"Marqueurs d'un seul caractère, séparés par des virgules, considérés comme terminés. L'espace n'est pas autorisé.",
		doneMarkersName: "Marqueurs de fin",
		insertBeforeExistingDoneTailDesc:
			"Conserver les tâches déjà terminées en bas et insérer les nouvelles tâches déplacées au-dessus.",
		insertBeforeExistingDoneTailName:
			"Insérer les tâches déplacées avant l'ancien groupe de tâches terminées",
		noticeMovedOne: "Move Done Down : {{count}} bloc de tâche terminée de premier niveau déplacé.",
		noticeMovedOther: "Move Done Down : {{count}} blocs de tâches terminées de premier niveau déplacés.",
		noticeNothingMoved:
			"Move Done Down : aucun bloc de tâche terminée de premier niveau à déplacer.",
		showNoticesDesc: "Afficher une notification après l'exécution de la commande.",
		showNoticesName: "Afficher les notifications",
	},
	es: {
		commandMoveCompletedTopLevelTasksDown: "Mover las tareas completadas de nivel superior hacia abajo",
		doneMarkersDesc:
			"Marcadores de un solo carácter separados por comas que se tratan como completados. No se permite el espacio.",
		doneMarkersName: "Marcadores de completado",
		insertBeforeExistingDoneTailDesc:
			"Mantener las tareas completadas existentes al final e insertar las tareas recién movidas encima.",
		insertBeforeExistingDoneTailName:
			"Insertar las tareas movidas antes del bloque antiguo de completadas",
		noticeMovedOne: "Move Done Down: se movió {{count}} bloque de tarea completada de nivel superior.",
		noticeMovedOther:
			"Move Done Down: se movieron {{count}} bloques de tareas completadas de nivel superior.",
		noticeNothingMoved:
			"Move Done Down: no hay bloques de tareas completadas de nivel superior para mover.",
		showNoticesDesc: "Mostrar una notificación después de ejecutar el comando.",
		showNoticesName: "Mostrar notificaciones",
	},
} as const;

type Language = keyof typeof translations;
type TranslationKey = keyof typeof translations.en;

function getSupportedLanguage(language: string): Language {
	const normalized = language.toLowerCase();
	const baseLanguage = normalized.split("-")[0];

	if (normalized === "zh" || normalized === "zh-cn" || normalized === "zh-hans") {
		return "zh";
	}

	if (
		baseLanguage === "de" ||
		baseLanguage === "es" ||
		baseLanguage === "fr" ||
		baseLanguage === "ru"
	) {
		return baseLanguage;
	}

	return "en";
}

export function t(
	key: TranslationKey,
	params: Record<string, string | number> = {},
	language = getLanguage(),
): string {
	const dictionary = translations[getSupportedLanguage(language)];
	let value: string = dictionary[key] ?? translations.en[key];

	for (const [name, replacement] of Object.entries(params)) {
		value = value.split(`{{${name}}}`).join(String(replacement));
	}

	return value;
}
