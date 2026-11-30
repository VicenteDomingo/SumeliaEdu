// Esctructura molt semblant al servei StudentService. La seguretat continua sent part de la base de dades. Les polítiques classes_all_admin i subjects_all_admin sols deixen crear a un admin d'eixa escola. Si un teacher crida a createClass rep una errada de Supabase. Hem de tenir clar que els components no paren directament amb Supabase. Li ho demanen al servei el que necessitem i aquest s'encarrega de la consulta

import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service'; // Importem el servei que ens permet la conexió a la BBDD i ens proporciona l'accés al client
import {
  ClassData,    // dades en enviar en crear una classe
  Profile,      // 1 fila de profiles (un usuari)
  SchoolClass,  // 1 fila de classes
  Subject,      // 1 fila de subjects
  SubjectData   // dades en crear una matèria (sense id)
} from '../models/database.models';

@Injectable({ 
  providedIn: 'root' 
})

// Volem agrupar en un mateix lloc totes les operacions relacionades amb les classes i les assignatures (consultar classes, mestres, assignatures i creació de classes i assignatures). d'aquesta manera, evitem repetir les consultes a Supabase en cada component. 
export class ClassService {

  constructor(private supabase: SupabaseService) {} // this.supabase

  // Totes les classes (SELECT * FROM classes ORDER BY name;). En aquest article: https://dev.to/gerald-mathew/i-built-a-supabase-style-query-client-that-talks-directly-to-postgres-2m29, i altra docuemtació aprenem a realitzar consultes a la BD en Supabase
  async getClasses() {
    const { data, error } = await this.supabase.client // ho prenem de la BBDD
      .from('classes') // (FROM classes)
      .select('*')     // (SELECT *)
      .order('name');  // ORDER BY name
    
    // console.log(data); // Array de 3 classes
    // console.log(error); // null
    // data?.forEach(clase => { // recorrem l'array
    //   console.log(clase.name); 
    // });
    // console.table(data); // dades en format taula
    
    return { data: data as SchoolClass[] | null, error }; // Val a dir que Supabase no sap quina forma tenen les nostres taules. Per aquesta raó, mantenim les interfícies iguals a les taules. Retornem un objecte amb dos camps. Amb "as" li diem a TypeScript: un llistat de classes, o null si hi ha error. "In TypeScript, the "as" keyword is utilized for creating type assertions. This allows an object to be considered as a different type than what the compiler originally inferred it to be. To implement the "as" keyword in TypeScript, a specific syntax is used." -> https://dev.to/starneit/understanding-typescript-as-keyword-2ne4
  }
  

  // Els usuaris amb rol teacher. S'usa per als desplegables de tutor i professor. Els dos formularis Create Class i Add Subject, necessiten els professors per als desplegables
  async getTeachers() {
    const { data, error } = await this.supabase.client
      .from('profiles')
      .select('*')
      .eq('role', 'teacher') // WHERE role = 'teacher'
      .order('full_name');

      // console.log(data); // 1 Professor
      // data?.forEach(teacher => {
      //   console.log(teacher.full_name); // Nom a la BBDD: Thabo Sithole
      // });

    return { data: data as Profile[] | null, error };
  }

  // Totes les assignatures (SELECT * FROM subjects ORDER BY name)
  async getSubjects() {
    const { data, error } = await this.supabase.client
      .from('subjects')
      .select('*')
      .order('name');

      // console.log(data); // 5 matèries
      // data?.forEach(subject =>{
      //   console.log(subject.name); // loop per veure les matèries
      // })
      
      
      
    return { data: data as Subject[] | null, error };
  }

  // Creem una classe
  async createClass(schoolClass: ClassData) {
    return await this.supabase.client
    .from('classes')
    .insert(schoolClass);
  }

  // Creem una matèria
  async createSubject(subject: SubjectData) {
    return await this.supabase.client
    .from('subjects')
    .insert(subject);
  }
}
