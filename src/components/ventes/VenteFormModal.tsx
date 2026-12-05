"use client";


import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getCompanyPreferences } from "@/lib/preferences";
import { socialContributionSummary } from "@/lib/socialContributions";
import Modal from "@/components/ui/Modal";
import TransactionFeesInline from "@/components/fees/TransactionFeesInline";
import type { TransactionFeeDraft } from "@/lib/transactionFees";
import type { VintedDraft } from "@/lib/vintedEmailParser";
import { suggestedVatModeForStock } from "@/lib/saleStockVatMode";
import {
  AvailableStockItem,
  Sale,
  SaleLineInput,
  SalePaymentMethod,
  SaleVatMode,
  SALE_VAT_MODE_CONFIG,
  validateSale,
} from "@/types/sale";
import {
  calculateMarginSale,
  calculateStandardSale,
  calculateStandardVAT,
  calculateStandardVATfromTTC,
  calculateMarginVAT,
} from "@/lib/saleCalculations";


interface VenteFormModalProps {
  ouvert: boolean;
  onFermer: () => void;
  onAjouter: (vente: VentePayload) => void;
  onModifier: (vente: VentePayload) => void;
  venteInitiale: Sale | null;
  stockItems: AvailableStockItem[];
  clients?: { id: string; name: string }[];
  prefillItem?: AvailableStockItem | null;
  importPrefill?: VintedDraft | null;
}

type VentePayload = {
  date: string;
  customerName: string;
  contactId?: string | null;
  vatMode: SaleVatMode;
  paymentMethod: SalePaymentMethod;
  subtotalHT: number;
  vatAmount: number;
  totalTTC: number;
  marginAmount: number;
  socialContributionRate: number | null;
  notes?: string;
  lines: SaleLineInput[];
  saveClient?: boolean;
  draftFees?: TransactionFeeDraft[];
};

interface FormLine {
  id: string;
  purchaseItemId?: string;
  itemReference?: string;
  itemName: string;
  quantity: string;
  unitPrice: string;
  purchaseCost: string;
  economicPurchaseCost: string;
  vatRate: string;
  notes: string;
}

function dateAujourdhui(): string {
  return new Date().toISOString().split("T")[0];
}

function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function emptyLine(vatRate = 21): FormLine {
  return {
    id: genId(),
    itemName: "",
    quantity: "1",
    unitPrice: "",
    purchaseCost: "",
    economicPurchaseCost: "",
    vatRate: String(vatRate),
    notes: "",
  };
}

const MAX_TEXT = {
  customerName: 120,
  itemName: 150,
  notes: 1000,
};

export default function VenteFormModal({
  ouvert,
  onFermer,
  onAjouter,
  onModifier,
  venteInitiale,
stockItems,
clients = [],
prefillItem = null,
importPrefill = null,
}: VenteFormModalProps) {
  const isEditing = Boolean(venteInitiale);

  const [form, setForm] = useState({
  date: dateAujourdhui(),
  customerName: "",
  contactId: null as string | null,
  vatMode: "standard_vat" as SaleVatMode,
  paymentMethod: "Virement" as SalePaymentMethod,
  notes: "",
  saveClient: false,
});

  const [modeMontantStandard, setModeMontantStandard] =
    useState<"ht" | "ttc">("ttc");

  const [defaultVatRate, setDefaultVatRate] = useState(21);
  const [defaultSocialRate, setDefaultSocialRate] = useState<number | null>(null);
  const [socialRate, setSocialRate] = useState("");
  const [lines, setLines] = useState<FormLine[]>([emptyLine()]);
  const [draftFees, setDraftFees] = useState<TransactionFeeDraft[]>([]);
  const [importStockChoice, setImportStockChoice] = useState<"yes" | "no" | null>(null);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<string[]>([
  "Virement",
  "Paypal",
  "Bancontact",
  "Cash",
]);
  const [contactDropdownOpen, setContactDropdownOpen] = useState(false);
  const [lineSearchQueries, setLineSearchQueries] = useState<Record<string, string>>({});
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const isDirtyRef = useRef(false);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);

  const inputClasses = `
    w-full min-w-0 rounded-lg px-3 py-2.5 text-base sm:text-sm
    bg-neutral-900/60 text-neutral-200
    border border-neutral-800
    placeholder:text-neutral-400
    focus:outline-none
    focus:border-amber-500/40
    focus:ring-1 focus:ring-amber-500/15
    transition-colors duration-150
  `;

  const labelClasses =
    "block text-[11px] font-semibold text-neutral-500 mb-2 uppercase tracking-wider";
  const lineLabelClasses =
    "block text-xs font-medium leading-snug text-neutral-300 mb-1.5";
useEffect(() => {
  async function loadPaymentMethods() {
    try {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data: membership } = await supabase
        .from("memberships")
        .select("company_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!membership) return;

      const prefs = await getCompanyPreferences(
        membership.company_id
      );

      if (
        prefs.defaultPaymentMethods &&
        prefs.defaultPaymentMethods.length > 0
      ) {
        setPaymentMethods(prefs.defaultPaymentMethods);
      }

      if (Number.isFinite(prefs.defaultVatRate)) {
        setDefaultVatRate(prefs.defaultVatRate);
      }
      setDefaultSocialRate(prefs.defaultSocialContributionRate);
    } catch (e) {
      console.error(e);
    }
  }

  loadPaymentMethods();
}, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLineSearchQueries({});
    setOpenDropdownId(null);
  }, [ouvert]);

  useEffect(() => {
    if (!ouvert) return;
    isDirtyRef.current = false;
    setShowUnsavedModal(false);

    if (!venteInitiale) {
      if (importPrefill?.kind === "sale") {
        const d = importPrefill;
        const fromExtension = d.key.includes(":vinted-web:") || d.key.includes(":vinted-group:");
        setForm({
          date: d.date || (fromExtension ? "" : dateAujourdhui()), customerName: d.counterparty || "Acheteur Vinted",
          contactId: null, vatMode: "standard_vat", paymentMethod: "Vinted",
          notes: "",
          saveClient: false,
        });
        setModeMontantStandard("ttc");
        setLines((d.items.length ? d.items : [d.title || "Article vendu sur Vinted"]).map((title, index, all) => ({
          ...emptyLine(defaultVatRate),
          itemName: title,
          // Une vente en lot possède plusieurs lignes, jamais une seule ligne pour tout le lot.
          // Le prix suggéré de chaque fiche est éditable ; un prix inconnu reste vide.
          unitPrice: d.itemPrices
            ? String(d.itemPrices[index] ?? "")
            : all.length === 1 ? String(d.sellerPrice ?? "") : "",
        })));
        setDraftFees([]);
        setImportStockChoice(null);
        setErreurs([]);
      } else if (prefillItem) {
        const vatMode: SaleVatMode = prefillItem.marginEligible
          ? "margin_vat"
          : "standard_vat";

        setForm({
          date: dateAujourdhui(),
          customerName: "",
          contactId: null,
          vatMode,
          paymentMethod: "Virement",
          notes: "",
          saveClient: false,
        });
        setModeMontantStandard("ttc");
        setLines([
          {
            id: genId(),
            purchaseItemId: prefillItem.id,
            itemReference: prefillItem.itemReference,
            itemName: prefillItem.itemName,
            quantity: "1",
            unitPrice: "",
            purchaseCost: String(prefillItem.unitCost),
            economicPurchaseCost: String(prefillItem.economicUnitCost ?? prefillItem.unitCost),
            vatRate: String(defaultVatRate),
            notes: "",
          },
        ]);
        setErreurs([]);
      } else {
        resetForm(defaultVatRate);
      }
      return;
    }

setSocialRate(venteInitiale.socialContributionRate == null ? "" : String(venteInitiale.socialContributionRate));
setForm({
  date: venteInitiale.date,
  customerName: venteInitiale.customerName,
  contactId: venteInitiale.contactId ?? null,
  vatMode: venteInitiale.vatMode,
  paymentMethod: venteInitiale.paymentMethod,
  notes: venteInitiale.notes || "",
  saveClient: false,
});

    setModeMontantStandard("ht");

    setLines(
      venteInitiale.lines && venteInitiale.lines.length > 0
        ? venteInitiale.lines.map((line) => ({
            id: line.id || genId(),
            purchaseItemId: line.purchaseItemId,
            itemReference: line.itemReference,
            itemName: line.itemName,
            quantity: String(line.quantity),
            unitPrice: String(line.unitPrice),
            purchaseCost:
              line.purchaseCost !== undefined ? String(line.purchaseCost) : "",
            economicPurchaseCost:
              line.economicPurchaseCost !== undefined ? String(line.economicPurchaseCost) :
              line.purchaseCost !== undefined ? String(line.purchaseCost) : "",
            vatRate: String(line.vatRate),
            notes: line.notes || "",
          }))
        : [emptyLine()]
    );

    setErreurs([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert, venteInitiale, prefillItem, importPrefill]);

  // A new sale inherits the optional default when loaded; a manual edit is preserved.
  // An existing sale always keeps its recorded rate (including NULL), never today's default.
  useEffect(() => {
    if (ouvert && !venteInitiale && !isDirtyRef.current) {
      setSocialRate(defaultSocialRate == null ? "" : String(defaultSocialRate));
    }
  }, [ouvert, venteInitiale, defaultSocialRate]);

  // Imported prices default to the company's VAT rate, even when preferences
  // arrive after the modal opens. Never overwrite a manually edited rate.
  useEffect(() => {
    if (ouvert && importPrefill?.kind === "sale" && !isDirtyRef.current) {
      setLines(prev => prev.map(line =>
        line.vatRate === String(defaultVatRate) ? line : { ...line, vatRate: String(defaultVatRate) }));
    }
  }, [ouvert, importPrefill, defaultVatRate]);

  const updateForm = (champ: keyof typeof form, valeur: string) => {
    isDirtyRef.current = true;
    setForm((prev) => ({
      ...prev,
      [champ]: valeur,
    }));
    setErreurs([]);
  };

  // Saisie libre : efface toujours le contactId (pas de matching par nom)
  const handleCustomerNameChange = (value: string) => {
    isDirtyRef.current = true;
    setForm((prev) => ({ ...prev, customerName: value, contactId: null }));
    setErreurs([]);
  };

  // Sélection depuis le dropdown : ID réel du contact, pas de matching
  const handleSelectContact = (contact: { id: string; name: string }) => {
    isDirtyRef.current = true;
    setForm((prev) => ({ ...prev, customerName: contact.name, contactId: contact.id }));
    setContactDropdownOpen(false);
    setErreurs([]);
  };

  const filteredContacts = useMemo(() => {
    if (!form.customerName.trim()) return clients;
    const q = form.customerName.toLowerCase();
    return clients.filter((c) => c.name.toLowerCase().includes(q));
  }, [clients, form.customerName]);

  const updateLine = (id: string, champ: keyof FormLine, valeur: string) => {
    isDirtyRef.current = true;
    setLines((prev) =>
      prev.map((line) =>
        line.id === id ? { ...line, [champ]: valeur } : line
      )
    );
    setErreurs([]);
  };

  const ajouterLigne = () => {
    isDirtyRef.current = true;
    setLines((prev) => [...prev, emptyLine(defaultVatRate)]);
  };

  const supprimerLigne = (id: string) => {
    isDirtyRef.current = true;
    setLines((prev) => prev.filter((line) => line.id !== id));
  };

  const choisirItemStock = (lineId: string, itemId: string) => {
    isDirtyRef.current = true;
    if (!itemId) {
      setLines((prev) =>
        prev.map((line) =>
          line.id === lineId
            ? {
                ...line,
                purchaseItemId: undefined,
                itemReference: undefined,
                purchaseCost: "",
                economicPurchaseCost: "",
              }
            : line
        )
      );
      return;
    }

    const item = stockItems.find((stockItem) => stockItem.id === itemId);
    if (!item) return;

    // Le régime initial sert de suggestion : tous les articles restent
    // sélectionnables, quel que soit le bouton TVA coché au départ.
    // L'utilisateur peut ensuite changer manuellement le régime.
    const suggestedVatMode = suggestedVatModeForStock(item.marginEligible);
    setForm((prev) => ({ ...prev, vatMode: suggestedVatMode }));
    setErreurs([]);

    setLines((prev) =>
      prev.map((line) =>
        line.id === lineId
          ? {
              ...line,
              purchaseItemId: item.id,
              itemReference: item.itemReference,
              itemName: item.itemName,
              purchaseCost: String(item.unitCost),
              economicPurchaseCost: String(item.economicUnitCost ?? item.unitCost),
              quantity: "1",
            }
          : line
      )
    );
  };

  const mappedLines: SaleLineInput[] = useMemo(() => {
    return lines.map((line) => {
      const quantity = Number(line.quantity) || 0;
      const vatRate = Number(line.vatRate) || 0;
      const rawUnitPrice = Number(line.unitPrice) || 0;

      // When the user enters TTC prices in standard VAT mode, keep unitPrice as TTC
      // and mark isTTC = true so calculations use the TTC-first formula.
      // Rounding TTC→HT per unit before summing loses precision across quantities.
      const isTTC = form.vatMode === "standard_vat" && modeMontantStandard === "ttc";
      const unitPrice = rawUnitPrice;

      return {
        purchaseItemId: line.purchaseItemId,
        itemReference: line.itemReference,
        itemName: line.itemName.trim(),
        quantity,
        unitPrice,
        isTTC,
        purchaseCost:
          line.purchaseCost.trim() !== "" ? Number(line.purchaseCost) : undefined,
        economicPurchaseCost:
          line.economicPurchaseCost.trim() !== "" ? Number(line.economicPurchaseCost) : undefined,
        vatRate,
        notes: line.notes.trim() || undefined,
      };
    });
  }, [lines, form.vatMode, modeMontantStandard]);

  const totals = useMemo(() => {
    if (form.vatMode === "margin_vat") {
      return calculateMarginSale({
        lines: mappedLines.map((line) => ({
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          purchaseCost: line.purchaseCost || 0,
          economicPurchaseCost: line.economicPurchaseCost,
          vatRate: line.vatRate,
        })),
      });
    }

    return {
      ...calculateStandardSale({
        lines: mappedLines.map((line) => ({
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          vatRate: line.vatRate,
          isTTC: line.isTTC,
        })),
      }),
      marginAmount: mappedLines.every((line) => line.economicPurchaseCost !== undefined)
        ? Math.round((
            calculateStandardSale({
              lines: mappedLines.map((line) => ({
                unitPrice: line.unitPrice, quantity: line.quantity,
                vatRate: line.vatRate, isTTC: line.isTTC,
              })),
            }).subtotalHT -
            mappedLines.reduce((sum, line) => sum + (line.economicPurchaseCost ?? 0) * line.quantity, 0)
          ) * 100) / 100
        : 0,
    };
  }, [form.vatMode, mappedLines]);

  const resetForm = (vatRate = defaultVatRate) => {
    isDirtyRef.current = false;
    setForm({
      date: dateAujourdhui(),
      customerName: "",
      contactId: null,
      vatMode: "standard_vat",
      paymentMethod: "Virement",
      notes: "",
      saveClient: false,
    });
    setModeMontantStandard("ttc");
    setSocialRate(defaultSocialRate == null ? "" : String(defaultSocialRate));
    setLines([emptyLine(vatRate)]);
    setDraftFees([]);
    setImportStockChoice(null);
    setErreurs([]);
  };

  const handleFermer = () => {
    if (showUnsavedModal) return;
    if (isEditing && isDirtyRef.current) {
      setShowUnsavedModal(true);
      return;
    }
    resetForm(defaultVatRate);
    onFermer();
  };

  const validateStock = (): string[] => {
    const stockErrors: string[] = [];

    mappedLines.forEach((line, index) => {
      if (!line.purchaseItemId) return;

      const stockItem = stockItems.find((item) => item.id === line.purchaseItemId);

      if (!stockItem && !isEditing) {
        stockErrors.push(`Ligne ${index + 1} : article en stock introuvable.`);
        return;
      }

      if (stockItem && line.quantity > stockItem.stockQuantity && !isEditing) {
        stockErrors.push(
          `Ligne ${index + 1} : stock insuffisant (${stockItem.stockQuantity} disponible).`
        );
      }
    });

    return stockErrors;
  };

  const handleSubmit = () => {
    if ((importPrefill?.key.includes(":vinted-web:") || importPrefill?.key.includes(":vinted-group:")) && !form.date) {
      setErreurs(["Renseignez la date réelle de la vente : l'extension ne peut pas la confirmer."]);
      return;
    }
    if (importPrefill?.kind === "sale") {
      if (!importStockChoice) {
        setErreurs(["Indiquez si les articles vendus se trouvent dans votre stock Kyrivo."]);
        return;
      }
      if (importStockChoice === "yes" && mappedLines.some(line => !line.purchaseItemId)) {
        setErreurs(["Sélectionnez dans votre stock chaque article vendu ou choisissez « Non »."]);
        return;
      }
    }
    const contributionRate = socialRate.trim() === "" ? null : Number(socialRate);
    if (contributionRate !== null && (
      !Number.isFinite(contributionRate) || contributionRate < 0 || contributionRate > 100 ||
      Math.abs(contributionRate * 100 - Math.round(contributionRate * 100)) > 1e-8
    )) {
      setErreurs(["Le taux de cotisations doit être compris entre 0 et 100 %, avec deux décimales au maximum."]);
      return;
    }
    const validation = validateSale({
      customerName: form.customerName,
      vatMode: form.vatMode,
      lines: mappedLines,
      notes: form.notes,
    });

    const stockErrors = validateStock();
    if (!validation.valid || stockErrors.length > 0) {
      setErreurs([...validation.errors, ...stockErrors]);
      return;
    }

    const payload: VentePayload = {
      date: form.date,
      customerName: form.customerName.trim(),
      contactId: form.contactId,
      vatMode: form.vatMode,
      paymentMethod: form.paymentMethod,
      subtotalHT: totals.subtotalHT,
      vatAmount: totals.vatAmount,
      totalTTC: totals.totalTTC,
      marginAmount: totals.marginAmount,
      socialContributionRate: contributionRate,
      notes: form.notes.trim() || undefined,
      lines: mappedLines,
      saveClient: form.saveClient,
      draftFees: !isEditing ? draftFees : undefined,
    };

    if (isEditing) {
      onModifier(payload);
    } else {
      onAjouter(payload);
    }
  };

  const numericSocialRate = socialRate.trim() === "" ? null : Number(socialRate);
  const socialPreview = numericSocialRate !== null && Number.isFinite(numericSocialRate) &&
    numericSocialRate >= 0 && numericSocialRate <= 100
    ? socialContributionSummary({ revenueHT: totals.subtotalHT, margin: totals.marginAmount, rate: numericSocialRate })
    : null;

  return (
    <>
    <Modal
      ouvert={ouvert}
      onFermer={handleFermer}
      titre={isEditing ? "Modifier la vente" : "Ajouter une vente"}
      maxWidthClassName="max-w-[1100px]"
      footer={
        <div className="flex w-full items-center gap-2 sm:justify-end sm:gap-3">
          <button
            type="button"
            onClick={handleFermer}
            className="flex-1 sm:flex-none rounded-lg px-3 sm:px-4 py-2.5 text-sm font-medium text-neutral-400 hover:bg-neutral-800/60 hover:text-neutral-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500/40"
          >
            Annuler
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            className="flex-1 sm:flex-none rounded-lg px-3 sm:px-5 py-2.5 text-sm font-semibold bg-amber-500 text-neutral-950 hover:bg-amber-400 active:scale-[0.97] transition-all duration-200 shadow-lg shadow-amber-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
          >
            {isEditing ? "Enregistrer" : "Ajouter la vente"}
          </button>
        </div>
      }
    >
      {importPrefill?.kind === "sale" && !isEditing && (
        <div className="mb-4 space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <p className="text-sm font-semibold text-amber-300">Vente Vinted préremplie — à vérifier</p>
          <p className="text-xs text-neutral-300">
            Commande annoncée, pas nécessairement finalisée. Vérifiez la date, le prix, les frais vendeur
            éventuels et le régime TVA. Les frais payés par l'acheteur à Vinted ne sont pas des frais vendeur.
          </p>
          {importPrefill.warnings.map((warning, index) =>
            <p key={index} className="text-xs text-amber-200/80">• {warning}</p>
          )}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-white">Les articles vendus se trouvent-ils dans votre stock Kyrivo ?</legend>
            <div className="flex gap-4">
              {(["yes", "no"] as const).map(choice => (
                <label key={choice} className="flex items-center gap-2 text-sm text-neutral-200">
                  <input type="radio" name="vinted-stock-choice" checked={importStockChoice === choice}
                    onChange={() => {
                      setImportStockChoice(choice);
                      if (choice === "no") setLines(prev => prev.map(line => ({
                        ...line,
                        purchaseItemId: undefined,
                        itemReference: undefined,
                        purchaseCost: "",
                        economicPurchaseCost: "",
                      })));
                    }} />
                  {choice === "yes" ? "Oui, sélectionner dans le stock" : "Non, vente sans stock"}
                </label>
              ))}
            </div>
            {importStockChoice === "yes" && (
              <p className="text-xs text-neutral-400">Utilisez « Rechercher un article en stock » pour chaque ligne.
                Ajustez les quantités et ajoutez une ligne si plusieurs articles ont été vendus.</p>
            )}
          </fieldset>
          {importPrefill.sellerPrice !== null && Math.round(totals.totalTTC * 100) !== Math.round(importPrefill.sellerPrice * 100) && (
            <p className="text-xs text-amber-300">
              Total actuel différent du prix annoncé sur Vinted ({importPrefill.sellerPrice.toFixed(2)} €) : vérifiez la répartition.
            </p>
          )}
        </div>
      )}
      <div className="ky-form-area grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        <div className="min-w-0 flex flex-col gap-5">
          <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 px-4 py-3">
            <p className="text-sm text-blue-200/80 leading-relaxed">
              Une vente ne peut contenir qu’un seul régime TVA. Pour mélanger TVA
              standard et TVA sur marge, créez deux ventes/factures séparées.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClasses}>Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => updateForm("date", e.target.value)}
                className={inputClasses}
              />
            </div>

            <div>
              <label className={labelClasses}>Client</label>
              <div className="relative">
                <input
                  type="text"
                  value={form.customerName}
                  maxLength={MAX_TEXT.customerName}
                  onChange={(e) => handleCustomerNameChange(e.target.value)}
                  onFocus={() => { if (clients.length > 0) setContactDropdownOpen(true); }}
                  onBlur={() => setTimeout(() => setContactDropdownOpen(false), 150)}
                  placeholder="Ex : Client comptoir"
                  className={`${inputClasses} ${form.contactId ? "pr-14" : ""}`}
                  autoComplete="off"
                />

                {form.contactId && (
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                    ✓ lié
                  </span>
                )}

                {contactDropdownOpen && filteredContacts.length > 0 && (
                  <ul className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border border-neutral-700 bg-neutral-900 shadow-2xl">
                    {filteredContacts.map((contact) => (
                      <li key={contact.id}>
                        <button
                          type="button"
                          onMouseDown={(e) => { e.preventDefault(); handleSelectContact(contact); }}
                          className={`w-full px-3 py-2.5 text-left text-sm transition-colors hover:bg-amber-500/10 ${
                            form.contactId === contact.id
                              ? "text-emerald-400 font-semibold"
                              : "text-neutral-200"
                          }`}
                        >
                          {contact.name}
                          {form.contactId === contact.id && (
                            <span className="ml-2 text-[10px] text-emerald-400">✓</span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className={labelClasses}>Régime TVA</label>

            <div className="grid grid-cols-2 gap-2">
              {(["standard_vat", "margin_vat"] as SaleVatMode[]).map((mode) => {
                const config = SALE_VAT_MODE_CONFIG[mode];
                const active = form.vatMode === mode;

                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateForm("vatMode", mode)}
                    className={`
                      rounded-lg px-4 py-3 text-sm border text-left
                      transition-all duration-150
                      ${
                        active
                          ? `${config.bg} ${config.text} ${config.border}`
                          : "bg-neutral-900/40 text-neutral-500 border-neutral-800 hover:border-neutral-700"
                      }
                    `}
                  >
                    <div className="font-semibold">{config.label}</div>
                    <div className="text-xs opacity-70 mt-0.5">
                      {config.description}
                    </div>
                  </button>
                );
              })}
            </div>

            {form.vatMode === "margin_vat" && lines.some((line) =>
              line.purchaseItemId && stockItems.some((item) =>
                item.id === line.purchaseItemId && !item.marginEligible
              )
            ) && (
              <p className="mt-2 text-xs text-amber-300/80">
                Un article sélectionné n'est pas identifié comme éligible au régime sur marge.
                Vérifiez le régime TVA avant l'enregistrement.
              </p>
            )}

            {form.vatMode === "margin_vat" && (
              <div className="mt-2 flex items-start gap-2.5 rounded-lg border border-blue-500/20 bg-blue-500/5 px-3 py-2.5">
                <svg className="h-3.5 w-3.5 text-blue-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
                </svg>
                <p className="text-[11px] text-neutral-400 leading-relaxed">
                  Le régime de TVA sur marge s'applique uniquement aux biens achetés sans TVA déductible (ex. achat à un particulier). Vérifiez avec votre comptable avant utilisation.
                </p>
              </div>
            )}
          </div>

          {form.vatMode === "standard_vat" && (
            <div className="flex items-center justify-between rounded-lg border border-neutral-800 bg-neutral-900/40 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-white">
                  Saisie des prix
                </p>
                <p className="text-xs text-neutral-500 mt-0.5">
                  En TVA standard, les prix peuvent être encodés en HT ou TTC.
                </p>
              </div>

              <div className="inline-flex p-0.5 rounded-md bg-neutral-900/60 border border-neutral-800">
                <button
                  type="button"
                  onClick={() => setModeMontantStandard("ht")}
                  className={`rounded px-3 py-1 text-[11px] font-semibold transition-all duration-150 ${
                    modeMontantStandard === "ht"
                      ? "bg-amber-500/15 text-amber-400"
                      : "text-neutral-500 hover:text-neutral-300"
                  }`}
                >
                  HT
                </button>

                <button
                  type="button"
                  onClick={() => setModeMontantStandard("ttc")}
                  className={`rounded px-3 py-1 text-[11px] font-semibold transition-all duration-150 ${
                    modeMontantStandard === "ttc"
                      ? "bg-amber-500/15 text-amber-400"
                      : "text-neutral-500 hover:text-neutral-300"
                  }`}
                >
                  TTC
                </button>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-neutral-800 bg-neutral-900/30">
            <div className="flex flex-col items-stretch gap-3 rounded-t-xl border-b border-neutral-800 bg-neutral-900/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-white">
                  Lignes de vente
                </h3>
                <p className="text-[11px] text-neutral-500 mt-0.5">
                  Sélectionnez un article en stock ou saisissez une ligne manuelle.
                  Le régime TVA s'adapte à l'article choisi et reste modifiable.
                </p>
              </div>

              <button
                type="button"
                onClick={ajouterLigne}
                className="inline-flex w-full flex-shrink-0 items-center justify-center gap-1.5 rounded-lg border border-neutral-700 px-3 py-2 text-xs font-semibold text-neutral-300 sm:w-auto sm:py-1.5 hover:bg-neutral-800 hover:text-white active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Ajouter une ligne
              </button>
            </div>

            <div className="p-3 space-y-2.5">
              {lines.map((line, index) => {
                const qty = Number(line.quantity) || 0;
                const unitPrice = Number(line.unitPrice) || 0;
                const vatRate = Number(line.vatRate) || 0;
                const purchaseCost = Number(line.purchaseCost) || 0;

                let ligneTotal = 0;
                let ligneMarge = 0;

                if (form.vatMode === "margin_vat") {
                  ligneTotal = unitPrice * qty;
                  ligneMarge = calculateMarginVAT({
                    salePriceTTC: ligneTotal,
                    purchaseCost: purchaseCost * qty,
                    vatRate,
                  }).marginNet;
                } else {
                  const calc =
                    modeMontantStandard === "ttc"
                      ? calculateStandardVATfromTTC({
                          unitPriceTTC: unitPrice,
                          quantity: qty,
                          vatRate,
                        })
                      : calculateStandardVAT({
                          unitPriceHT: unitPrice,
                          quantity: qty,
                          vatRate,
                        });
                  ligneTotal = calc.totalTTC;
                }

                return (
                <div
                  key={line.id}
                  className="min-w-0 rounded-lg border border-neutral-800 bg-neutral-900/40"
                >
                  <div className="flex items-center justify-between px-3 py-1.5 border-b border-neutral-800/80 bg-neutral-900/40">
                    <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                      Ligne #{index + 1}
                    </span>

                    <button
                      type="button"
                      onClick={() => supprimerLigne(line.id)}
                      className="inline-flex items-center justify-center h-6 w-6 rounded-md text-neutral-400 hover:bg-red-500/10 hover:text-red-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40"
                      title="Supprimer cette ligne"
                    >
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

                  <div className="min-w-0 p-3 space-y-3">
                    <div>
                      {line.purchaseItemId ? (
                        <div className="flex items-center gap-2 rounded-lg border border-neutral-700 bg-neutral-900/60 px-3 py-2">
                          <div className="flex-1 min-w-0 flex items-baseline gap-1.5">
                            <span className="font-mono text-sm font-semibold text-amber-400 shrink-0">
                              {line.itemReference}
                            </span>
                            <span className="text-neutral-500 text-sm">·</span>
                            <span className="text-sm text-neutral-200 truncate">
                              {line.itemName}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              choisirItemStock(line.id, "");
                              setLineSearchQueries((prev) => ({ ...prev, [line.id]: "" }));
                              setOpenDropdownId(line.id);
                            }}
                            className="shrink-0 rounded px-2 py-1 text-[11px] font-semibold text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 transition-colors"
                          >
                            Changer
                          </button>
                        </div>
                      ) : (
                        <div className={"relative " + (importPrefill?.kind === "sale" && importStockChoice !== "yes" ? "hidden" : "")}>
                          <label htmlFor={`sale-search-${line.id}`} className={lineLabelClasses}>Rechercher un article en stock</label>
                          <input
                            id={`sale-search-${line.id}`}
                            type="text"
                            value={lineSearchQueries[line.id] || ""}
                            onChange={(e) =>
                              setLineSearchQueries((prev) => ({
                                ...prev,
                                [line.id]: e.target.value,
                              }))
                            }
                            onFocus={() => setOpenDropdownId(line.id)}
                            onBlur={() =>
                              setTimeout(() => setOpenDropdownId(null), 150)
                            }
                            placeholder="Article en stock : référence, nom, catégorie…"
                            className={inputClasses}
                            autoComplete="off"
                          />

                          {openDropdownId === line.id && (() => {
                            const q = (lineSearchQueries[line.id] || "").toLowerCase().trim();
                            const filtered = q
                              ? stockItems.filter(
                                  (item) =>
                                    (item.itemReference || "").toLowerCase().includes(q) ||
                                    (item.itemName || "").toLowerCase().includes(q) ||
                                    (item.category || "").toLowerCase().includes(q)
                                )
                              : stockItems;
                            const visible = filtered.slice(0, 50);

                            return (
                              <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-lg border border-neutral-700 bg-neutral-900 shadow-2xl">
                                {stockItems.length === 0 ? (
                                  <div className="px-4 py-6 text-center text-sm text-neutral-500">
                                    Aucun article en stock disponible.
                                  </div>
                                ) : visible.length === 0 ? (
                                  <div className="px-4 py-6 text-center text-sm text-neutral-500">
                                    Aucun résultat pour cette recherche.
                                  </div>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onMouseDown={(e) => e.preventDefault()}
                                      onClick={() => {
                                        choisirItemStock(line.id, "");
                                        setLineSearchQueries((prev) => ({ ...prev, [line.id]: "" }));
                                        setOpenDropdownId(null);
                                      }}
                                      className="w-full px-4 py-2.5 text-left text-sm text-neutral-500 hover:bg-neutral-800/60 transition-colors border-b border-neutral-800"
                                    >
                                      — Ligne manuelle / aucun item lié —
                                    </button>

                                    {visible.map((item) => (
                                      <button
                                        key={item.id}
                                        type="button"
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => {
                                          choisirItemStock(line.id, item.id);
                                          setLineSearchQueries((prev) => ({ ...prev, [line.id]: "" }));
                                          setOpenDropdownId(null);
                                        }}
                                        className="w-full px-4 py-3 text-left hover:bg-amber-500/10 transition-colors border-b border-neutral-800/50 last:border-0"
                                      >
                                        <div className="flex items-baseline gap-1.5">
                                          <span className="font-mono text-sm font-semibold text-amber-400">
                                            {item.itemReference}
                                          </span>
                                          <span className="text-neutral-500 text-sm">·</span>
                                          <span className="text-sm text-neutral-200 truncate">
                                            {item.itemName}
                                          </span>
                                        </div>
                                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-neutral-500">
                                          {item.category && (
                                            <>
                                              <span>{item.category}</span>
                                              <span>·</span>
                                            </>
                                          )}
                                          <span>Stock : {item.stockQuantity}</span>
                                          <span>·</span>
                                          <span>
                                            Coût :{" "}
                                            {item.unitCost.toLocaleString("fr-BE", {
                                              style: "currency",
                                              currency: "EUR",
                                            })}
                                          </span>
                                          <span>·</span>
                                          <span>TVA marge : {item.marginEligible ? "oui" : "non"}</span>
                                        </div>
                                      </button>
                                    ))}

                                    {filtered.length > 50 && (
                                      <div className="px-4 py-2.5 text-center text-[11px] text-neutral-500 border-t border-neutral-800">
                                        Affinez la recherche pour voir plus de résultats.
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <label htmlFor={`sale-name-${line.id}`} className={lineLabelClasses}>Nom de l’article</label>
                    <input
                      id={`sale-name-${line.id}`}
                      type="text"
                      value={line.itemName}
                      maxLength={MAX_TEXT.itemName}
                      onChange={(e) =>
                        updateLine(line.id, "itemName", e.target.value)
                      }
                      placeholder="Nom de l'article"
                      className={inputClasses}
                    />
                    </div>

                    <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-[70px_minmax(0,1fr)_78px_minmax(116px,auto)]">
                      <div className="order-1 min-w-0">
                        <label htmlFor={`sale-quantity-${line.id}`} className={lineLabelClasses}>Quantité</label>
                        <input
                          id={`sale-quantity-${line.id}`}
                          type="number"
                          min="1"
                          max="9999"
                          value={line.quantity}
                          onChange={(e) =>
                            updateLine(line.id, "quantity", e.target.value)
                          }
                          onWheel={(e) => e.currentTarget.blur()}
                          className={inputClasses}
                        />
                      </div>

                      <div className="order-3 col-span-2 min-w-0 lg:order-2 lg:col-span-1">
                        <label htmlFor={`sale-price-${line.id}`} className={lineLabelClasses}>
                          Prix de vente unitaire {form.vatMode === "standard_vat" ? modeMontantStandard.toUpperCase() : "TTC"} (€)
                        </label>
                        <input
                          id={`sale-price-${line.id}`}
                          type="number"
                          min="0"
                          max="999999"
                          step="0.01"
                          value={line.unitPrice}
                          onChange={(e) =>
                            updateLine(line.id, "unitPrice", e.target.value)
                          }
                          onWheel={(e) => e.currentTarget.blur()}
                          placeholder="0.00"
                          className={inputClasses}
                        />
                      </div>

                      <div className="order-2 min-w-0 lg:order-3">
                        <label htmlFor={`sale-vat-${line.id}`} className={lineLabelClasses}>TVA (%)</label>
                        <input
                          id={`sale-vat-${line.id}`}
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          value={line.vatRate}
                          onChange={(e) =>
                            updateLine(line.id, "vatRate", e.target.value)
                          }
                          onWheel={(e) => e.currentTarget.blur()}
                          className={inputClasses}
                        />
                      </div>

                      <div className="order-4 col-span-2 min-w-0 lg:col-span-1">
                        <label className={lineLabelClasses}>Total de la ligne (TTC)</label>
                        <div className="flex min-h-10 items-center justify-end rounded-lg border border-neutral-800/60 bg-neutral-900/30 px-2.5 py-2 text-base text-neutral-100 font-semibold tabular-nums text-right break-words lg:text-sm">
                          {ligneTotal.toLocaleString("fr-BE", {
                            style: "currency",
                            currency: "EUR",
                          })}
                        </div>
                      </div>
                    </div>

                    {form.vatMode === "margin_vat" && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="min-w-0">
                          <label htmlFor={`sale-purchase-cost-${line.id}`} className={lineLabelClasses}>
                            Coût d'achat unitaire TTC (€)
                          </label>
                          <input
                            id={`sale-purchase-cost-${line.id}`}
                            type="number"
                            min="0"
                            max="999999"
                            step="0.01"
                            value={line.purchaseCost}
                            onChange={(e) =>
                              updateLine(line.id, "purchaseCost", e.target.value)
                            }
                            onWheel={(e) => e.currentTarget.blur()}
                            placeholder="Coût unitaire"
                            className={inputClasses}
                          />
                            {line.purchaseItemId && stockItems.some((stockItem) =>
                              stockItem.id === line.purchaseItemId && stockItem.fiscalCostReviewRequired
                            ) && (
                              <p className="mt-1 text-[11px] leading-relaxed text-neutral-500">
                                Coût repris de l'achat enregistré. Vous pouvez l'ajuster ici selon votre justificatif.
                              </p>
                            )}
                        </div>

                        <div className="min-w-0">
                          <label className={lineLabelClasses}>Marge de la ligne</label>
                          <div className="flex min-h-10 items-center justify-end rounded-lg border border-neutral-800/60 bg-neutral-900/30 px-2.5 py-2 text-sm text-emerald-400 font-medium tabular-nums text-right break-words">
                            {ligneMarge.toLocaleString("fr-BE", {
                              style: "currency",
                              currency: "EUR",
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    <textarea
                      rows={1}
                      value={line.notes}
                      maxLength={MAX_TEXT.notes}
                      onChange={(e) =>
                        updateLine(line.id, "notes", e.target.value)
                      }
                      placeholder="Notes ligne (facultatif)..."
                      className={`${inputClasses} resize-y`}
                    />
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 md:sticky md:top-0 md:self-start">
          <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 overflow-hidden">
            {form.vatMode === "margin_vat" ? (
              <>
                <div className="flex justify-between items-center px-4 py-3 bg-neutral-900/60">
                  <span className="text-white font-semibold text-sm">Total encaissé</span>
                  <span className="text-white font-bold text-base tabular-nums">
                    {totals.totalTTC.toLocaleString("fr-BE", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>

                <div className="flex justify-between text-sm px-4 py-2 border-t border-neutral-800/60">
                  <span className="text-neutral-500">Coût total</span>
                  <span className="text-neutral-300 font-medium tabular-nums">
                    {(totals.totalTTC - (totals.marginAmount + totals.vatAmount)).toLocaleString("fr-BE", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>

                <div className="flex justify-between text-sm px-4 py-2 border-t border-neutral-800/60">
                  <span className="text-neutral-500">Marge TTC</span>
                  <span className="text-violet-400 font-medium tabular-nums">
                    {(totals.marginAmount + totals.vatAmount).toLocaleString("fr-BE", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>

                <div className="flex justify-between text-sm px-4 py-2 border-t border-neutral-800/60">
                  <span className="text-neutral-500">TVA sur marge</span>
                  <span className="text-cyan-400 font-medium tabular-nums">
                    {totals.vatAmount.toLocaleString("fr-BE", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>

                <div className="flex justify-between items-center px-4 py-3 border-t border-neutral-800/60 bg-emerald-500/[0.06]">
                  <span className="text-emerald-400 font-semibold text-sm">Marge nette</span>
                  <span className="text-emerald-400 font-bold text-base tabular-nums">
                    {totals.marginAmount.toLocaleString("fr-BE", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between text-sm px-4 py-2.5">
                  <span className="text-neutral-500">HT / Base</span>
                  <span className="text-neutral-300 font-medium tabular-nums">
                    {totals.subtotalHT.toLocaleString("fr-BE", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>

                <div className="flex justify-between text-sm px-4 py-2.5 border-t border-neutral-800/60">
                  <span className="text-neutral-500">TVA</span>
                  <span className="text-cyan-400 font-medium tabular-nums">
                    {totals.vatAmount.toLocaleString("fr-BE", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>

                <div className="flex justify-between items-center px-4 py-3 border-t border-neutral-800/60 bg-neutral-900/60">
                  <span className="text-white font-semibold text-sm">Total TTC</span>
                  <span className="text-white font-bold text-base tabular-nums">
                    {totals.totalTTC.toLocaleString("fr-BE", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </span>
                </div>
              </>
            )}
          </div>

          {erreurs.length > 0 && (
            <div className="rounded-lg border border-red-500/25 bg-red-500/10 px-4 py-3">
              <ul className="space-y-1 text-sm text-red-300">
                {erreurs.map((erreur) => (
                  <li key={erreur}>• {erreur}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 px-4 py-3">
            <label htmlFor="sale-social-rate" className={labelClasses}>Cotisations sociales estimées (%) · facultatif</label>
            <input
              id="sale-social-rate"
              type="number"
              min={0}
              max={100}
              step={0.01}
              value={socialRate}
              onChange={(e) => { isDirtyRef.current = true; setSocialRate(e.target.value); setErreurs([]); }}
              onWheel={(e) => e.currentTarget.blur()}
              placeholder="Non appliquées"
              className={inputClasses}
            />
            <p className="mt-2 text-[11px] leading-relaxed text-neutral-500">
              Laissez vide si non concerné. Estimation sur le chiffre d'affaires hors TVA de la vente,
              sans modifier la TVA, les prix ni les factures.
            </p>
            {socialPreview && (
              <div className="mt-3 space-y-1.5 border-t border-neutral-800 pt-3 text-xs">
                <div className="flex items-center justify-between gap-2 text-neutral-300">
                  <span>Cotisations estimées</span>
                  <span className="tabular-nums text-amber-300">{socialPreview.contribution.toFixed(2)} €</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-neutral-300">
                  <span>CA HT après cotisations</span>
                  <span className="tabular-nums">{socialPreview.revenueAfter.toFixed(2)} €</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-emerald-300">
                  <span>Marge estimée après cotisations</span>
                  <span className="tabular-nums">{socialPreview.marginAfter.toFixed(2)} €</span>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className={labelClasses}>Mode de paiement</label>
            <select
              value={form.paymentMethod}
              onChange={(e) =>
                updateForm("paymentMethod", e.target.value as SalePaymentMethod)
              }
              className={inputClasses}
            >
             {paymentMethods.map((method) => (
    <option key={method} value={method}>
      {method}
    </option>
  ))}
            </select>
          </div>

          <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 px-4 py-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.saveClient}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    saveClient: e.target.checked,
                  }))
                }
                className="
                  mt-0.5 h-4 w-4 rounded border-neutral-700
                  bg-neutral-900 text-amber-500
                  focus:ring-amber-500/20
                "
              />

              <div>
                <p className="text-sm font-medium text-white">
                  Enregistrer ce client dans les contacts
                </p>

                <p className="text-xs text-neutral-500 mt-0.5">
                  Le client sera ajouté automatiquement dans l’onglet Contacts.
                </p>
              </div>
            </label>
          </div>

          {!isEditing && (
            <TransactionFeesInline fees={draftFees} onChange={setDraftFees} isSale={true} />
          )}
          <div>
            <label className={labelClasses}>Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              maxLength={MAX_TEXT.notes}
              onChange={(e) => updateForm("notes", e.target.value)}
              placeholder="Notes..."
              className={`${inputClasses} resize-none`}
            />
          </div>
        </div>
      </div>
    </Modal>

    {showUnsavedModal && (
      <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 animate-overlay-fade">
        <div className="w-full max-w-sm rounded-2xl border border-neutral-800 bg-neutral-950 shadow-2xl overflow-hidden animate-modal-pop">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/60 to-transparent" />
          <div className="p-6">
            <h2 className="text-base font-semibold text-white">
              Modifications non enregistrées
            </h2>
            <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
              Voulez-vous sauvegarder les modifications ?
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedModal(false);
                  isDirtyRef.current = false;
                  resetForm(defaultVatRate);
                  onFermer();
                }}
                className="rounded-lg border border-neutral-800 bg-neutral-900 px-4 py-2 text-sm font-semibold text-neutral-300 hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500/40"
              >
                Non
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedModal(false);
                  handleSubmit();
                }}
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
              >
                Oui
              </button>
            </div>
          </div>
        </div>
      </div>
    )}
    </>
  );
}