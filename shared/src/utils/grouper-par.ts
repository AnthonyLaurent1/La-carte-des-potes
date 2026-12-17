/**
 * Regroupe les éléments par clé en conservant leur ordre dans chaque groupe.
 *
 * @typeParam Element - Type d’un élément de la collection.
 * @typeParam Cle - Type de la clé calculée pour chaque élément.
 * @param elements - Collection à parcourir sans la modifier.
 * @param clePour - Fonction qui détermine la clé d’un élément.
 * @returns Une `Map` dont les clés et les éléments gardent leur type d’origine.
 * @example
 * ```ts
 * const parAdresse = grouperPar(avis, (contribution) => contribution.adresseId);
 * const avisDeLAdresse = parAdresse.get(adresseId) ?? [];
 * ```
 */
export function grouperPar<Element, Cle>(
  elements: Iterable<Element>,
  clePour: (element: Element) => Cle,
): Map<Cle, Element[]> {
  const groupes = new Map<Cle, Element[]>();
  for (const element of elements) {
    const cle = clePour(element);
    const groupe = groupes.get(cle);
    if (groupe) {
      groupe.push(element);
    } else {
      groupes.set(cle, [element]);
    }
  }
  return groupes;
}
