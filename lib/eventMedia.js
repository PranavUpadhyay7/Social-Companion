import { GridFSBucket, ObjectId } from "mongodb";
import authMongoClient from "@/lib/authMongo";

export async function eventMediaBucket() {
  return (await eventMediaStore()).bucket;
}

// The bucket with its database and name, for lib/mediaThumbs.js.
export async function eventMediaStore() {
  const client = await authMongoClient.connect();
  const db = client.db();
  return { bucket: new GridFSBucket(db, { bucketName: "eventMedia" }), db, name: "eventMedia" };
}

export function eventMediaObjectId(value) {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}
