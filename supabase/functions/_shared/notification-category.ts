// Quel interrupteur de Mon compte (table notification_settings) s'applique : les votes d'un
// foyer, tout ce qui concerne un repas à plusieurs, la liste de courses, ou l'idée de vote
// (11 h, 18 h). Sans Deno : importé par la logique pure testée avec node.
export type NotificationCategory = "votes" | "meals" | "shopping" | "vote_ideas";
