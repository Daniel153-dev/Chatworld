/**
 * polyfill.ts
 *
 * Ce fichier contient un polyfill pour l'objet global `EventTarget`,
 * qui n'est pas disponible dans certains environnements JavaScript,
 * notamment le moteur Hermes utilisé par React Native.
 *
 * L'ajout de ce polyfill permet aux bibliothèques qui dépendent
 * de `EventTarget` de fonctionner sans provoquer de `ReferenceError`.
 */
import { DeviceEventEmitter } from 'react-native';

// On vérifie si EventTarget n'existe pas déjà
if (typeof EventTarget === 'undefined') {
  // On crée une classe de substitution qui implémente le comportement de base
  // d'EventTarget en utilisant le système d'événements de React Native
  // comme solution de repli.
  // Note: Ceci est un polyfill très basique et peut ne pas couvrir tous
  // les cas d'usage avancés de l'API EventTarget.
  class EventTargetPolyfill {
    // La map pour stocker les écouteurs d'événements
    private listeners: Record<string, ((...args: any[]) => void)[]>;

    constructor() {
      this.listeners = {};
    }

    // Méthode pour ajouter un écouteur d'événement
    addEventListener(
      type: string,
      listener: (...args: any[]) => void,
      options?: boolean | AddEventListenerOptions
    ) {
      if (!this.listeners[type]) {
        this.listeners[type] = [];
      }
      this.listeners[type].push(listener);
      // Fallback pour utiliser le système d'événements de React Native
      // si l'API est appelée sur une autre cible que la classe
      DeviceEventEmitter.addListener(type, listener);
    }

    // Méthode pour retirer un écouteur d'événement
    removeEventListener(
      type: string,
      listener: (...args: any[]) => void,
      options?: boolean | EventListenerOptions
    ) {
      if (this.listeners[type]) {
        this.listeners[type] = this.listeners[type].filter(l => l !== listener);
      }
      // Supprime aussi l'écouteur du fallback
      DeviceEventEmitter.removeListener(type, listener);
    }

    // Méthode pour déclencher un événement
    dispatchEvent(event: Event) {
      const type = event.type;
      if (this.listeners[type]) {
        this.listeners[type].forEach(listener => listener(event));
      }
      return true;
    }
  }

  // On assigne notre polyfill à la variable globale EventTarget
  (global as any).EventTarget = EventTargetPolyfill;
  
}
