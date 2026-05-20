import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'cloud',
    component: () => import('../views/CloudDashboard.vue'),
  },
  {
    path: '/terminal',
    name: 'terminal',
    component: () => import('../views/VehicleTerminal.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
