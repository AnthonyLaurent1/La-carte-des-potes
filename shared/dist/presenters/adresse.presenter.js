import { presenterAvis } from './avis.presenter.js';
function presenterChampsCommuns(adresse) {
    return {
        id: adresse.id,
        nom: adresse.nom,
        type: adresse.type,
        quartier: adresse.quartier,
        budgetParPersonne: adresse.budgetParPersonne,
        coordonnees: {
            latitude: adresse.latitude,
            longitude: adresse.longitude,
        },
    };
}
export function presenterResumeAdresse(adresse, statistiques) {
    return {
        ...presenterChampsCommuns(adresse),
        nombreAvis: statistiques.nombreAvis,
        noteMoyenne: statistiques.noteMoyenne,
    };
}
export function presenterDetailAdresse(adresse, avis) {
    return {
        ...presenterChampsCommuns(adresse),
        groupeId: adresse.groupeId,
        rue: adresse.rue,
        specialite: adresse.specialite,
        avis: avis.map(presenterAvis),
    };
}
