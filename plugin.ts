import { plugin } from "@earendil-works/pi-roam/v1";
export const projectPlugin = plugin("quangthai.project");
export const messages = projectPlugin.messages({
	en: {
		kind: "Project board",
		projects: "Projects",
		projectWindow: "Open in new window",
		pinProject: "Pin project",
		unpinProject: "Unpin project",
		unreadProject: "Mark as unread",
		readProject: "Mark as read",
		projectPreferences: "Project settings",
		projectAlerts: "Notifications",
		archiveProject: "Archive project",
		localFolder: "Link local folder",
		chooseFolder: "Link repository or folder",
		view: "Threads",
		read: "View threads",
		write: "Manage threads",
	},
});
