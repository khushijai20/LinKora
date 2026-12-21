import { utmSchema } from '../validators/schemas.js';
import {
  generateUtm,
  listUserCampaigns,
  deleteUserCampaign,
} from '../services/utmService.js';

export async function generate(req, res, next) {
  try {
    const parsed = utmSchema.parse(req.body);
    const result = await generateUtm(req.user.id, parsed);
    res.status(parsed.save ? 201 : 200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function list(req, res, next) {
  try {
    const campaigns = await listUserCampaigns(req.user.id);
    res.json({ campaigns });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const result = await deleteUserCampaign(req.user.id, req.params.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
