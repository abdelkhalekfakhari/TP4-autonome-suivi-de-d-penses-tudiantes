import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Categorie = 'Cours' | 'Transport' | 'Vie';

type Depense = {
  id: number;
  libelle: string;
  montant: number;
  categorie: Categorie;
  validee: boolean;
};

type Filtre = 'Toutes' | 'En attente';

const BUDGET_INITIAL = 200;
const CATEGORIES: Categorie[] = ['Cours', 'Transport', 'Vie'];

const DEPENSES_INITIALES: Depense[] = [
  { id: 1, libelle: 'Cahier', montant: 35, categorie: 'Cours', validee: true },
  { id: 2, libelle: 'Transport', montant: 20, categorie: 'Transport', validee: false },
  { id: 3, libelle: 'Livre', montant: 120, categorie: 'Cours', validee: true },
  { id: 4, libelle: 'Café', montant: 15, categorie: 'Vie', validee: false },
];

function analyserMontant(texte: string): { valeur?: number; erreur?: string } {
  const propre = texte.trim().replace(',', '.');
  if (!propre) {
    return { erreur: 'Veuillez saisir un montant.' };
  }
  if (!/^-?\d+(\.\d+)?$/.test(propre)) {
    return { erreur: 'Le montant doit être numérique.' };
  }
  const valeur = Number(propre);
  if (!Number.isFinite(valeur) || valeur <= 0) {
    return { erreur: 'Le montant doit être strictement positif.' };
  }
  const partiesDecimales = propre.split('.')[1];
  if (partiesDecimales && partiesDecimales.length > 2) {
    return { erreur: 'Maximum 2 décimales autorisées.' };
  }
  return { valeur: Math.round(valeur * 100) / 100 };
}

function formaterMad(valeur: number): string {
  const arrondi = Math.round(valeur * 100) / 100;
  return Number.isInteger(arrondi) ? `${arrondi} MAD` : `${arrondi.toFixed(2)} MAD`;
}

export default function App() {
  const [depenses, setDepenses] = useState<Depense[]>(DEPENSES_INITIALES);
  const [libelle, setLibelle] = useState('');
  const [montantTexte, setMontantTexte] = useState('');
  const [categorie, setCategorie] = useState<Categorie>('Cours');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filtre, setFiltre] = useState<Filtre>('Toutes');
  const [message, setMessage] = useState('');
  const [estErreur, setEstErreur] = useState(false);

  const prochainId = useMemo(() => {
    const maxId = depenses.reduce((max, item) => Math.max(max, item.id), 0);
    return maxId + 1;
  }, [depenses]);

  const stats = useMemo(() => {
    const total = depenses.reduce((acc, item) => acc + item.montant, 0);
    const valide = depenses
      .filter((item) => item.validee)
      .reduce((acc, item) => acc + item.montant, 0);
    const enAttente = depenses
      .filter((item) => !item.validee)
      .reduce((acc, item) => acc + item.montant, 0);
    const solde = BUDGET_INITIAL - total;

    return {
      nombre: depenses.length,
      total,
      valide,
      enAttente,
      solde,
    };
  }, [depenses]);

  const depensesVisibles = useMemo(() => {
    if (filtre === 'En attente') {
      return depenses.filter((item) => !item.validee);
    }
    return depenses;
  }, [depenses, filtre]);

  function reinitialiserFormulaire() {
    setLibelle('');
    setMontantTexte('');
    setCategorie('Cours');
    setEditingId(null);
  }

  function validerEtSoumettre() {
    const libelleNettoye = libelle.trim();
    if (!libelleNettoye) {
      setMessage('Le libellé est obligatoire.');
      setEstErreur(true);
      return;
    }

    const resultatMontant = analyserMontant(montantTexte);
    if (resultatMontant.erreur || resultatMontant.valeur === undefined) {
      setMessage(resultatMontant.erreur ?? 'Montant invalide.');
      setEstErreur(true);
      return;
    }

    const montantValide = resultatMontant.valeur;

    if (editingId !== null) {
      setDepenses((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? { ...item, libelle: libelleNettoye, montant: montantValide, categorie }
            : item
        )
      );
      reinitialiserFormulaire();
      setMessage('Dépense modifiée.');
      setEstErreur(false);
      return;
    }

    const nouvelleDepense: Depense = {
      id: prochainId,
      libelle: libelleNettoye,
      montant: montantValide,
      categorie,
      validee: false,
    };

    setDepenses((prev) => [...prev, nouvelleDepense]);
    reinitialiserFormulaire();
    setMessage('Dépense ajoutée.');
    setEstErreur(false);
  }

  function commencerModification(item: Depense) {
    setEditingId(item.id);
    setLibelle(item.libelle);
    setMontantTexte(String(item.montant));
    setCategorie(item.categorie);
    setMessage('');
    setEstErreur(false);
  }

  function annulerModification() {
    reinitialiserFormulaire();
    setMessage('');
    setEstErreur(false);
  }

  function basculerValidation(id: number) {
    setDepenses((prev) =>
      prev.map((item) => (item.id === id ? { ...item, validee: !item.validee } : item))
    );
    setMessage('Statut mis à jour.');
    setEstErreur(false);
  }

  function supprimerDepense(id: number) {
    setDepenses((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) {
      reinitialiserFormulaire();
    }
    setMessage('Dépense supprimée.');
    setEstErreur(false);
  }

  const texteBudget =
    stats.solde < 0
      ? `Budget dépassé de ${formaterMad(Math.abs(stats.solde))}`
      : `Budget restant : ${formaterMad(stats.solde)}`;

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={depensesVisibles}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.contenu}
        ListHeaderComponent={
          <View>
            <Text style={styles.titre}>CampusBudget</Text>
            <Text style={styles.sousTitre}>Mes dépenses étudiantes</Text>

            <View style={styles.carteStats}>
              <Text style={styles.ligneStat}>
                Dépenses : {stats.nombre} | Total : {formaterMad(stats.total)}
              </Text>
              <Text style={styles.ligneStat}>
                Validées : {formaterMad(stats.valide)} | En attente : {formaterMad(stats.enAttente)}
              </Text>
              <Text style={[styles.budgetTexte, stats.solde < 0 && styles.depassement]}>
                {texteBudget}
              </Text>
            </View>

            <View style={styles.formulaire}>
              <Text style={styles.titreSection}>
                {editingId !== null ? 'Modifier la dépense' : 'Nouvelle dépense'}
              </Text>

              <TextInput
                style={styles.champ}
                placeholder="Libellé (ex: Photocopies)"
                value={libelle}
                onChangeText={setLibelle}
              />

              <TextInput
                style={styles.champ}
                placeholder="Montant en MAD (ex: 30 ou 12,5)"
                keyboardType="decimal-pad"
                value={montantTexte}
                onChangeText={setMontantTexte}
              />

              <View style={styles.ligneBoutons}>
                {CATEGORIES.map((cat) => {
                  const actif = categorie === cat;
                  return (
                    <Pressable
                      key={cat}
                      style={[styles.boutonChoix, actif && styles.boutonActif]}
                      onPress={() => setCategorie(cat)}
                    >
                      <Text style={[styles.texteChoix, actif && styles.texteActif]}>{cat}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.ligneBoutons}>
                <Pressable style={styles.boutonPrincipal} onPress={validerEtSoumettre}>
                  <Text style={styles.textePrincipal}>
                    {editingId !== null ? 'Enregistrer' : 'Ajouter'}
                  </Text>
                </Pressable>

                {editingId !== null && (
                  <Pressable style={styles.boutonSecondaire} onPress={annulerModification}>
                    <Text style={styles.texteSecondaire}>Annuler</Text>
                  </Pressable>
                )}
              </View>

              {message !== '' && (
                <Text style={[styles.message, estErreur ? styles.erreur : styles.succes]}>
                  {message}
                </Text>
              )}
            </View>

            <View style={styles.barreFiltre}>
              <Pressable
                style={[styles.boutonFiltre, filtre === 'Toutes' && styles.boutonActif]}
                onPress={() => setFiltre('Toutes')}
              >
                <Text style={[styles.texteChoix, filtre === 'Toutes' && styles.texteActif]}>
                  Toutes
                </Text>
              </Pressable>

              <Pressable
                style={[styles.boutonFiltre, filtre === 'En attente' && styles.boutonActif]}
                onPress={() => setFiltre('En attente')}
              >
                <Text style={[styles.texteChoix, filtre === 'En attente' && styles.texteActif]}>
                  En attente
                </Text>
              </Pressable>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.carteDepense}>
            <View style={styles.infosDepense}>
              <Text style={styles.libelleDepense}>
                {item.libelle} : {formaterMad(item.montant)}
              </Text>
              <Text style={styles.metaDepense}>
                {item.categorie} • {item.validee ? 'Validée' : 'En attente'}
              </Text>
            </View>

            <View style={styles.actionsDepense}>
              <Pressable style={styles.boutonAction} onPress={() => basculerValidation(item.id)}>
                <Text style={styles.texteAction}>
                  {item.validee ? 'En attente' : 'Valider'}
                </Text>
              </Pressable>

              <Pressable style={styles.boutonAction} onPress={() => commencerModification(item)}>
                <Text style={styles.texteAction}>Modifier</Text>
              </Pressable>

              <Pressable
                style={[styles.boutonAction, styles.boutonSupprimer]}
                onPress={() => supprimerDepense(item.id)}
              >
                <Text style={styles.texteSupprimer}>Supprimer</Text>
              </Pressable>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.listeVide}>Aucune dépense à afficher.</Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F6FA' },
  contenu: { padding: 16, paddingBottom: 32 },
  titre: { fontSize: 24, fontWeight: '700', color: '#0F294A' },
  sousTitre: { fontSize: 14, color: '#4B5563', marginBottom: 12 },
  carteStats: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  ligneStat: { fontSize: 13, color: '#1F2937', marginBottom: 4 },
  budgetTexte: { fontSize: 14, fontWeight: '700', color: '#047857', marginTop: 4 },
  depassement: { color: '#B91C1C' },
  formulaire: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  titreSection: { fontSize: 15, fontWeight: '700', color: '#0F294A', marginBottom: 8 },
  champ: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    marginBottom: 10,
  },
  ligneBoutons: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  boutonChoix: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  boutonActif: { backgroundColor: '#1D4ED8', borderColor: '#1D4ED8' },
  texteChoix: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
  texteActif: { color: '#FFFFFF' },
  boutonPrincipal: {
    flex: 1,
    backgroundColor: '#0F294A',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  textePrincipal: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  boutonSecondaire: {
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    backgroundColor: '#F3F4F6',
  },
  texteSecondaire: { color: '#374151', fontWeight: '600', fontSize: 13 },
  message: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  erreur: { color: '#B91C1C' },
  succes: { color: '#047857' },
  barreFiltre: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  boutonFiltre: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  carteDepense: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infosDepense: { marginBottom: 8 },
  libelleDepense: { fontSize: 15, fontWeight: '700', color: '#111827' },
  metaDepense: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  actionsDepense: { flexDirection: 'row', gap: 8 },
  boutonAction: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 6,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
  },
  texteAction: { fontSize: 12, fontWeight: '600', color: '#1D4ED8' },
  boutonSupprimer: { backgroundColor: '#FEF2F2' },
  texteSupprimer: { fontSize: 12, fontWeight: '600', color: '#B91C1C' },
  listeVide: { textAlign: 'center', color: '#6B7280', marginTop: 20, fontSize: 14 },
});