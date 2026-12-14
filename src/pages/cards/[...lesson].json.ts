import { getCollection } from 'astro:content';
import { prepareItems } from '@/lib/quiz-data';
export async function getStaticPaths(){
  return (await getCollection('quizzes')).map(q=>({params:{lesson:q.id},props:{items:q.data.items}}));
}
export async function GET({props}:import('astro').APIContext){
  return Response.json(await prepareItems(props.items));
}
