import type { EmergencyContact, SavedDestination } from '@journeybuddy/shared';
import { FieldValue, type Firestore, Timestamp } from 'firebase-admin/firestore';

export interface ChildRecord {
  id: string;
  parentUid: string;
  name: string;
}

export interface PairingRecord {
  childId: string;
  parentUid: string;
  expiresAt: Date;
}

/**
 * Firestore data layout:
 *   children/{childId}                 { parentUid, name, createdAt }
 *   children/{childId}/destinations/{id}
 *   children/{childId}/contacts/{id}
 *   pairingCodes/{code}                { childId, parentUid, expiresAt }
 *   devices/{anonymousUid}             { childId, pairedAt }
 */
export class FirestoreChildRepository {
  constructor(private readonly db: Firestore) {}

  async createChild(parentUid: string, name: string): Promise<ChildRecord> {
    const ref = this.db.collection('children').doc();
    await ref.set({ parentUid, name, createdAt: FieldValue.serverTimestamp() });
    return { id: ref.id, parentUid, name };
  }

  async findChild(childId: string): Promise<ChildRecord | undefined> {
    const snap = await this.db.collection('children').doc(childId).get();
    if (!snap.exists) return undefined;
    const { parentUid, name } = snap.data() as { parentUid: string; name: string };
    return { id: snap.id, parentUid, name };
  }

  async listChildren(parentUid: string): Promise<ChildRecord[]> {
    const snap = await this.db.collection('children').where('parentUid', '==', parentUid).get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as { parentUid: string; name: string }) }));
  }

  private destinations(childId: string) {
    return this.db.collection('children').doc(childId).collection('destinations');
  }

  private contacts(childId: string) {
    return this.db.collection('children').doc(childId).collection('contacts');
  }

  async listDestinations(childId: string): Promise<SavedDestination[]> {
    const snap = await this.destinations(childId).get();
    return snap.docs.map((d) => d.data() as SavedDestination);
  }

  newDestinationId(childId: string): string {
    return this.destinations(childId).doc().id;
  }

  async saveDestination(childId: string, destination: SavedDestination): Promise<void> {
    await this.destinations(childId).doc(destination.id).set(destination);
  }

  async destinationExists(childId: string, destinationId: string): Promise<boolean> {
    return (await this.destinations(childId).doc(destinationId).get()).exists;
  }

  async deleteDestination(childId: string, destinationId: string): Promise<void> {
    await this.destinations(childId).doc(destinationId).delete();
  }

  async listContacts(childId: string): Promise<EmergencyContact[]> {
    const snap = await this.contacts(childId).get();
    return snap.docs.map((d) => d.data() as EmergencyContact);
  }

  newContactId(childId: string): string {
    return this.contacts(childId).doc().id;
  }

  /** Replaces the whole contact list in one batch, so "exactly one primary" always holds. */
  async replaceContacts(childId: string, contacts: EmergencyContact[], removedIds: string[] = []): Promise<void> {
    const batch = this.db.batch();
    for (const c of contacts) batch.set(this.contacts(childId).doc(c.id), c);
    for (const id of removedIds) batch.delete(this.contacts(childId).doc(id));
    await batch.commit();
  }

  async savePairingCode(code: string, record: PairingRecord): Promise<boolean> {
    try {
      await this.db.collection('pairingCodes').doc(code).create({ ...record, expiresAt: Timestamp.fromDate(record.expiresAt) });
      return true;
    } catch {
      return false; // code already in use
    }
  }

  /** Atomically uses up a pairing code and links the device. Returns the child id, or undefined if invalid/expired. */
  async claimPairingCode(code: string, deviceUid: string, now: Date): Promise<string | undefined> {
    const codeRef = this.db.collection('pairingCodes').doc(code);
    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(codeRef);
      if (!snap.exists) return undefined;
      const { childId, expiresAt } = snap.data() as { childId: string; expiresAt: Timestamp };
      tx.delete(codeRef);
      if (expiresAt.toDate() < now) return undefined;
      tx.set(this.db.collection('devices').doc(deviceUid), { childId, pairedAt: FieldValue.serverTimestamp() });
      return childId;
    });
  }

  async findDeviceChildId(deviceUid: string): Promise<string | undefined> {
    const snap = await this.db.collection('devices').doc(deviceUid).get();
    return snap.exists ? (snap.data() as { childId: string }).childId : undefined;
  }

  async countDevices(childId: string): Promise<number> {
    const snap = await this.db.collection('devices').where('childId', '==', childId).count().get();
    return snap.data().count;
  }

  async removeDevice(deviceUid: string): Promise<void> {
    await this.db.collection('devices').doc(deviceUid).delete();
  }

  async removeDevices(childId: string): Promise<void> {
    const snap = await this.db.collection('devices').where('childId', '==', childId).get();
    const batch = this.db.batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}
