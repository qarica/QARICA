import {QtktLibrary} from "@/components/technique-references";
import {hasPermission,requireUserContext} from "@/lib/auth";
export default async function Page(){
 const {user}=await requireUserContext();
 return <QtktLibrary manage={hasPermission(user,"technique_catalog.manage")}/>;
}