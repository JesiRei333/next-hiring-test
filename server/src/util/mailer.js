export async function enviarCorreoReactivacion({ to, nombre }) {
  console.log(`[MAIL MOCK] A ${to}: Hola ${nombre}, tu cuenta fue reactivada.`);
  return { ok:true };
}
