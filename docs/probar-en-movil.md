# Probar la app en el móvil con un túnel de Cloudflare

El móvil solo permite la cámara y la ubicación en páginas HTTPS. Un túnel rápido de Cloudflare
publica tu servidor local de Vite en una dirección HTTPS temporal, sin crear cuenta ni desplegar.

## Preparación (una vez)

1. Ten `NatureMaps-Backend` y `NatureMaps-Frontend` clonados y ejecuta `npm install` en los dos.
2. En el frontend, crea `.env.local` (git lo ignora) con:

   ```
   VITE_API_URL=/api
   ```

   Así el móvil pide la API a la misma dirección del túnel y Vite la reenvía al backend
   (`localhost:3000`). Con el valor por defecto, el móvil buscaría el backend en sí mismo.
3. Comprueba que `vite.config.ts` tiene el bloque `server`:

   ```ts
   server: {
     allowedHosts: ['.trycloudflare.com'],
     proxy: {
       '/api': { target: 'http://localhost:3000', rewrite: (path) => path.replace(/^\/api/, '') },
     },
   },
   ```

## Arrancar

Usa tres terminales.

```bash
# 1. En NatureMaps-Backend
npm run dev            # con tu base de datos (DATABASE_URL en .env)
npm run dev:snapshot   # o, en su lugar, con los datos locales del repo

# 2. En NatureMaps-Frontend
npm run dev

# 3. En cualquier carpeta
npx cloudflared tunnel --url http://localhost:5173
```

La tercera terminal muestra una dirección `https://….trycloudflare.com`. Ábrela en el móvil.
Si Vite arranca en otro puerto porque el 5173 está ocupado, usa ese puerto en el túnel.

## Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `Blocked request. This host (...) is not allowed` | El servidor de Vite que está en marcha no tiene `allowedHosts`. Comprueba desde qué carpeta lo arrancaste y reinícialo. |
| La app abre pero no carga datos | El backend no está en el puerto 3000 o falta `VITE_API_URL=/api`. Reinicia Vite después de cambiar `.env.local`. |
| La dirección ha dejado de funcionar | Cada arranque del túnel crea una dirección nueva. Usa la última. |

## Precaución

Mientras el túnel está abierto, cualquiera que tenga la dirección puede entrar en tu servidor de
desarrollo y usar la API local. Ciérralo con `Ctrl+C` al terminar.
