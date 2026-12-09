import { Router } from 'express';
import { body } from 'express-validator';
import { validationResult } from 'express-validator';
import { authGuard, requireRoles } from '../auth/auth.middleware';
import { AppError } from '@shared/utils/app-error';
import { normalizeGymId } from '@shared/utils/gym';
import * as S from './marketplace.service';
const router = Router();
function validate(req:any,_res:any,next:any){const e=validationResult(req);if(!e.isEmpty())return next(new AppError(e.array().map((x:any)=>x.msg).join(', '),400));next();}
router.post('/products', authGuard, requireRoles(1,2), [body('gym_id').isString().notEmpty(), body('name').isString().notEmpty(), body('price').isNumeric()], validate, async (req:any,res:any,next:any)=>{try{res.status(201).json({status:'success',product:await S.createProduct({...req.body,gym_id:normalizeGymId(req.body.gym_id)})});}catch(e){next(e);}});
router.get('/products', authGuard, async (req:any,res:any,next:any)=>{try{res.json({status:'success',products:await S.listProducts(normalizeGymId(req.query.gym_id||req.user?.gym_id))});}catch(e){next(e);}});
router.patch('/products/:id', authGuard, requireRoles(1,2), async (req:any,res:any,next:any)=>{try{const patch={...(req.body||{})}; if(patch.gym_id!==undefined) patch.gym_id=normalizeGymId(patch.gym_id); res.json({status:'success',product:await S.updateProduct(req.params.id,patch)});}catch(e){next(e);}});
router.delete('/products/:id', authGuard, requireRoles(1,2), async (req:any,res:any,next:any)=>{try{res.json({status:'success',result:await S.deleteProduct(req.params.id)});}catch(e){next(e);}});
router.post('/orders', authGuard, [body('gym_id').isString().notEmpty(), body('user_id').isString().notEmpty(), body('product_id').isString().notEmpty()], validate, async (req:any,res:any,next:any)=>{try{const {gym_id,user_id,product_id,quantity=1}=req.body; res.status(201).json({status:'success',order:await S.createOrder(normalizeGymId(gym_id),user_id,product_id,quantity)});}catch(e){next(e);}});
router.get('/orders', authGuard, async (req:any,res:any,next:any)=>{try{const gym=req.query.gym_id?normalizeGymId(req.query.gym_id):null;res.json({status:'success',orders:await S.listOrders(gym)});}catch(e){next(e);}});
router.patch('/orders/:id/status', authGuard, requireRoles(1,2), async (req:any,res:any,next:any)=>{try{res.json({status:'success',order:await S.updateOrderStatus(req.params.id,req.body.status)});}catch(e){next(e);}});
export {router as marketplaceRouter};
export default router;
