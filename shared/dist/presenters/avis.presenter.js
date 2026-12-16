export function presenterAvis(avis) {
    return {
        id: avis.id,
        note: avis.note,
        commentaire: avis.commentaire,
        creeLe: avis.creeLe instanceof Date ? avis.creeLe.toISOString() : avis.creeLe,
        auteur: {
            id: avis.auteur.id,
            pseudo: avis.auteur.pseudo,
        },
    };
}
